// src/services/twoPhaseCommitService.js
//
// PURPOSE: Implements the 2PC PARTICIPANT role for this warehouse.
//
// ─────────────────────────────────────────────────────────────
// QUICK 2PC RECAP (from the participant's point of view):
//
// Phase 1 — PREPARE:
//   Coordinator asks: "Can you handle this transaction?"
//   We check stock, lock inventory, save a pending record, reply YES or NO.
//
// Phase 2a — COMMIT:
//   Coordinator says: "Everyone said YES. Apply the change."
//   We permanently deduct inventory, release the lock, mark COMMITTED.
//
// Phase 2b — ABORT:
//   Coordinator says: "Someone said NO (or timed out). Undo everything."
//   We release the lock, mark ABORTED. Inventory unchanged.
//
// ─────────────────────────────────────────────────────────────
// RACE CONDITION PREVENTION — HOW MONGODB ATOMIC OPS HELP:
//
// The dangerous moment is between "check stock" and "lock stock".
// If two requests both check simultaneously and both see "stock = 50",
// both could lock 40 units each → locking 80 units that don't exist.
//
// We prevent this with MongoDB's findOneAndUpdate with a CONDITION:
//   "Only lock if availableQuantity >= requested quantity"
// MongoDB executes this atomically — the check and the update
// happen in a single operation. No two requests can both succeed.
//
// This is the equivalent of a Compare-And-Swap (CAS) instruction
// in CPU architecture — the foundation of lock-free data structures.
// ─────────────────────────────────────────────────────────────

import Inventory from "../models/Inventory.js";
import PendingTransaction from "../models/PendingTransaction.js";
import sendLog from "./loggerClient.js";

const WAREHOUSE_ID = process.env.WAREHOUSE_ID || "warehouse-unknown";

// ─────────────────────────────────────────────
// PHASE 1: PREPARE
// ─────────────────────────────────────────────
export const prepare = async ({ transactionId, productId, quantity }) => {

  // Guard: has this warehouse already seen this transaction?
  // The coordinator might retry PREPARE on network timeout.
  // If we already prepared, return YES again (idempotent).
  const existing = await PendingTransaction.findOne({ transactionId });
  if (existing) {
    if (existing.state === "PREPARED") {
      console.log(`♻️  [${WAREHOUSE_ID}] Duplicate PREPARE for ${transactionId} — returning YES`);
      return { vote: "YES", reason: "Already prepared (idempotent retry)" };
    }
    // If already COMMITTED or ABORTED, this is a protocol error
    return {
      vote: "NO",
      reason: `Transaction already in state: ${existing.state}`,
    };
  }

  // ─────────────────────────────────────────────
  // ATOMIC LOCK OPERATION
  //
  // findOneAndUpdate with conditions is MongoDB's atomic CAS:
  //   Find a product WHERE:
  //     - productId matches
  //     - (quantity - lockedQuantity) >= requested quantity
  //   IF FOUND: increment lockedQuantity by requested amount
  //   IF NOT FOUND: stock is insufficient → vote NO
  //
  // The condition in the query IS the check + lock in one step.
  // MongoDB's document-level locking ensures no other operation
  // can modify this document between the check and the update.
  // ─────────────────────────────────────────────
  // DEMO DELAY — simulate network latency for concurrent transaction demo
  const DEMO_DELAY_MS = parseInt(process.env.PREPARE_DELAY_MS) || 0;
  if (DEMO_DELAY_MS > 0) {
    console.log(`⏳ [${WAREHOUSE_ID}] Demo delay: waiting ${DEMO_DELAY_MS}ms...`);
    await new Promise((resolve) => setTimeout(resolve, DEMO_DELAY_MS));
  }

  
  const lockedItem = await Inventory.findOneAndUpdate(
    {
      productId,
      // MongoDB evaluates this expression server-side, atomically:
      // "only match if available stock >= requested quantity"
      $expr: {
        $gte: [
          { $subtract: ["$quantity", "$lockedQuantity"] }, // availableQty
          quantity,                                         // requested
        ],
      },
    },
    {
      $inc: { lockedQuantity: quantity }, // Atomically increment locked amount
    },
    {
      new: true, // Return the UPDATED document (so we can log the new state)
    }
  );

  // If no document was returned, either product doesn't exist or stock is low
  if (!lockedItem) {
    const item = await Inventory.findOne({ productId });

    const reason = !item
      ? `Product ${productId} not found in ${WAREHOUSE_ID}`
      : `Insufficient stock — available: ${item.availableQuantity}, requested: ${quantity}`;

    console.log(`🔴 [${WAREHOUSE_ID}] VOTE NO for ${transactionId}: ${reason}`);

    await sendLog({
      transactionId,
      eventType: "VOTE_NO",
      status: "FAILURE",
      message: reason,
      metadata: { productId, requested: quantity, warehouseId: WAREHOUSE_ID },
    });

    return { vote: "NO", reason };
  }

  // Lock succeeded — save the pending transaction record
  await PendingTransaction.create({
    transactionId,
    productId,
    quantity,
    state: "PREPARED",
  });

  console.log(
    `🟢 [${WAREHOUSE_ID}] VOTE YES for ${transactionId} | locked ${quantity} units of ${productId}`
  );

  await sendLog({
    transactionId,
    eventType: "VOTE_YES",
    status: "SUCCESS",
    message: `Locked ${quantity} units of ${productId}`,
    metadata: {
      productId,
      quantity,
      warehouseId: WAREHOUSE_ID,
      newLockedQuantity: lockedItem.lockedQuantity,
      availableAfterLock: lockedItem.availableQuantity,
    },
  });

  return {
    vote: "YES",
    lockedQuantity: quantity,
    availableAfterLock: lockedItem.availableQuantity,
  };
};

// ─────────────────────────────────────────────
// PHASE 2a: COMMIT
// Permanently apply the inventory change
// ─────────────────────────────────────────────
export const commit = async ({ transactionId }) => {

  // Find the pending transaction for this warehouse
  const pending = await PendingTransaction.findOne({ transactionId });

  if (!pending) {
    return { success: false, reason: `No prepared transaction found: ${transactionId}` };
  }

  // Idempotency check: if already committed, return success
  // The coordinator might retry COMMIT if it didn't get an ACK
  if (pending.state === "COMMITTED") {
    console.log(`♻️  [${WAREHOUSE_ID}] Duplicate COMMIT for ${transactionId} — already done`);
    return { success: true, reason: "Already committed (idempotent retry)" };
  }

  if (pending.state === "ABORTED") {
    return { success: false, reason: "Cannot commit — transaction was already aborted" };
  }

  const { productId, quantity } = pending;

  // ─────────────────────────────────────────────
  // ATOMIC COMMIT OPERATION
  //
  // Two things happen atomically in MongoDB:
  //   1. Deduct `quantity` from the real stock (quantity -= N)
  //   2. Release the lock (lockedQuantity -= N)
  //
  // Both happen in one findOneAndUpdate call.
  // If only step 1 succeeded and we crashed, we'd have deducted
  // stock but left it locked — permanently unavailable.
  // Atomic updates prevent this partial-failure scenario.
  // ─────────────────────────────────────────────
  await Inventory.findOneAndUpdate(
    { productId },
    {
      $inc: {
        quantity: -quantity,        // Permanently deduct
        lockedQuantity: -quantity,  // Release the lock
      },
    }
  );

  // Update transaction state
  pending.state = "COMMITTED";
  await pending.save();

  console.log(
    `✅ [${WAREHOUSE_ID}] COMMITTED ${transactionId} | deducted ${quantity} units of ${productId}`
  );

  await sendLog({
    transactionId,
    eventType: "COMMIT_ACK",
    status: "SUCCESS",
    message: `Committed: deducted ${quantity} units of ${productId}`,
    metadata: { productId, quantity, warehouseId: WAREHOUSE_ID },
  });

  return { success: true, committed: { productId, quantity } };
};

// ─────────────────────────────────────────────
// PHASE 2b: ABORT
// Roll back — release lock, no inventory change
// ─────────────────────────────────────────────
export const abort = async ({ transactionId }) => {

  const pending = await PendingTransaction.findOne({ transactionId });

  if (!pending) {
    // Idempotency: if we never prepared, abort is a no-op
    console.log(`♻️  [${WAREHOUSE_ID}] ABORT for unknown ${transactionId} — treating as no-op`);
    return { success: true, reason: "No prepared transaction found — no-op" };
  }

  if (pending.state === "ABORTED") {
    console.log(`♻️  [${WAREHOUSE_ID}] Duplicate ABORT for ${transactionId} — already done`);
    return { success: true, reason: "Already aborted (idempotent retry)" };
  }

  if (pending.state === "COMMITTED") {
    return { success: false, reason: "Cannot abort — transaction already committed" };
  }

  const { productId, quantity } = pending;

  // Release the lock ONLY — do NOT touch `quantity`
  // The stock was never actually moved, so we just remove the reservation
  await Inventory.findOneAndUpdate(
    { productId },
    {
      $inc: { lockedQuantity: -quantity }, // Release the lock
    }
  );

  pending.state = "ABORTED";
  await pending.save();

  console.log(
    `🔁 [${WAREHOUSE_ID}] ABORTED ${transactionId} | released lock on ${quantity} units of ${productId}`
  );

  await sendLog({
    transactionId,
    eventType: "ABORT_ACK",
    status: "SUCCESS",
    message: `Aborted: released lock on ${quantity} units of ${productId}`,
    metadata: { productId, quantity, warehouseId: WAREHOUSE_ID },
  });

  return { success: true, released: { productId, quantity } };
};
