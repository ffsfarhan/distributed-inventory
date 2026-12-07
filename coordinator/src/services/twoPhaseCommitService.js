// src/services/twoPhaseCommitService.js
//
// PURPOSE: The complete 2PC protocol implementation for the coordinator.
//
// ─────────────────────────────────────────────────────────────
// ROUTING LOGIC (added for supply chain realism):
//
// Before Phase 1, the coordinator queries each warehouse's inventory
// to find which nodes actually have the stock. It then routes the
// transaction to ONLY those warehouses — not all of them blindly.
//
// THREE ROUTING STRATEGIES:
//
// 1. SINGLE WAREHOUSE FULFILLMENT (preferred):
//    One warehouse has enough stock alone → only that one participates
//    e.g. Order 50 units, warehouse-a has 200 → only warehouse-a involved
//
// 2. SPLIT FULFILLMENT:
//    No single warehouse has enough → split across multiple warehouses
//    e.g. Order 250 units, each has 100 → split: 100 + 100 + 50
//    Each warehouse gets a PREPARE for its own portion only
//
// 3. INSUFFICIENT STOCK:
//    Combined stock across all warehouses < requested → ABORT immediately
//    No PREPARE sent at all — fail fast
//
// WHY THIS IS BETTER THAN HITTING ALL WAREHOUSES:
//   - Reduces unnecessary network calls
//   - Warehouses not involved are not locked
//   - Models real supply chain routing decisions
//   - Still uses full 2PC for participating nodes — atomicity preserved
// ─────────────────────────────────────────────────────────────

import { v4 as uuidv4 } from "uuid";
import axios from "axios";
import Transaction from "../models/Transaction.js";
import sendLog from "./loggerClient.js";
import {
  sendPrepareToAll,
  sendCommitToAll,
  sendAbortToAll,
} from "./warehouseClient.js";

const getWarehouseUrls = () => {
  const raw = process.env.WAREHOUSE_URLS || "http://localhost:5001";
  return raw.split(",").map((url) => url.trim()).filter(Boolean);
};

// ─────────────────────────────────────────────
// ROUTING: Query all warehouses for current stock
// Returns array of { url, warehouseId, available }
// ─────────────────────────────────────────────
const queryWarehouseStock = async (warehouseUrls, productId) => {
  const stockChecks = warehouseUrls.map(async (url) => {
    try {
      const response = await axios.get(`${url}/inventory`, { timeout: 5000 });
      const inventory = response.data.inventory || [];
      const item = inventory.find((i) => i.productId === productId);
      return {
        url,
        warehouseId: response.data.warehouseId || url,
        available: item ? item.availableQuantity : 0,
        found: Boolean(item),
      };
    } catch (err) {
      console.warn(`⚠️  Could not query stock at ${url}: ${err.message}`);
      return { url, warehouseId: url, available: 0, found: false };
    }
  });

  return Promise.all(stockChecks);
};

// ─────────────────────────────────────────────
// ROUTING DECISION: Which warehouses participate and how much each fulfills
//
// Returns array of { url, warehouseId, quantity }
// quantity = how many units THIS warehouse should handle
// ─────────────────────────────────────────────
const routeTransaction = (stockInfo, requestedQuantity) => {
  const available = stockInfo.filter((w) => w.available > 0);

  // Sort by available stock descending — fulfill from richest warehouse first
  available.sort((a, b) => b.available - a.available);

  const totalAvailable = available.reduce((sum, w) => sum + w.available, 0);

  // Not enough stock across ALL warehouses combined
  if (totalAvailable < requestedQuantity) {
    return {
      feasible: false,
      reason: `Insufficient total stock across all warehouses — available: ${totalAvailable}, requested: ${requestedQuantity}`,
      participants: [],
    };
  }

  // Strategy 1: Single warehouse can fulfill entire order (preferred)
  const single = available.find((w) => w.available >= requestedQuantity);
  if (single) {
    console.log(`📍 ROUTING: Single warehouse fulfillment → ${single.warehouseId} (has ${single.available} units)`);
    return {
      feasible: true,
      strategy: "SINGLE",
      participants: [{ url: single.url, warehouseId: single.warehouseId, quantity: requestedQuantity }],
    };
  }

  // Strategy 2: Split across multiple warehouses
  console.log(`📍 ROUTING: Split fulfillment across ${available.length} warehouses`);
  const participants = [];
  let remaining = requestedQuantity;

  for (const warehouse of available) {
    if (remaining <= 0) break;
    const taking = Math.min(warehouse.available, remaining);
    participants.push({ url: warehouse.url, warehouseId: warehouse.warehouseId, quantity: taking });
    remaining -= taking;
    console.log(`   → ${warehouse.warehouseId}: ${taking} units (has ${warehouse.available})`);
  }

  return { feasible: true, strategy: "SPLIT", participants };
};

// ─────────────────────────────────────────────
// MAIN ENTRY POINT
// ─────────────────────────────────────────────
export const executePurchaseTransaction = async ({ productId, quantity }) => {
  const allWarehouseUrls = getWarehouseUrls();
  const transactionId = uuidv4();

  console.log("\n" + "=".repeat(60));
  console.log(`NEW TRANSACTION: ${transactionId}`);
  console.log(`   Product: ${productId} | Quantity: ${quantity}`);
  console.log("=".repeat(60));

  // ── ROUTING PHASE (before 2PC) ────────────────────────────
  // Query all warehouses to see who has stock
  // This is the coordinator's routing intelligence
  console.log("\n-- ROUTING: Querying warehouse stock levels...");
  const stockInfo = await queryWarehouseStock(allWarehouseUrls, productId);

  stockInfo.forEach((w) => {
    console.log(`   ${w.warehouseId}: ${w.available} units available`);
  });

  const routing = routeTransaction(stockInfo, quantity);

  // Log routing decision
  await sendLog({
    transactionId,
    eventType: "TRANSACTION_STARTED",
    status: "PENDING",
    message: routing.feasible
      ? `Routed to ${routing.participants.length} warehouse(s) using ${routing.strategy} strategy`
      : `Routing failed — ${routing.reason}`,
    metadata: {
      productId,
      quantity,
      routingStrategy: routing.strategy || "NONE",
      participants: routing.participants,
      stockInfo,
    },
  });

  // Fail fast if no warehouse can fulfill — no 2PC needed
  if (!routing.feasible) {
    console.log(`\nROUTING ABORT: ${routing.reason}`);

    // Still create a transaction record for audit trail
    const tx = await Transaction.create({
      transactionId,
      productId,
      quantity,
      state: "ABORTED",
      decision: "ABORT",
      abortReason: routing.reason,
      participants: allWarehouseUrls.map((url) => ({
        warehouseUrl: url,
        warehouseId: url,
        vote: "NO",
        reason: "Routing: insufficient stock",
        acknowledged: true,
      })),
      prepareStartedAt: new Date(),
      completedAt: new Date(),
      decisionMadeAt: new Date(),
    });

    await sendLog({
      transactionId,
      eventType: "TRANSACTION_ABORTED",
      status: "FAILURE",
      message: routing.reason,
      metadata: { productId, quantity, stockInfo },
    });

    return {
      success: false,
      decision: "ABORT",
      transactionId,
      abortReason: routing.reason,
      participants: tx.participants,
    };
  }

  // Extract just the URLs of participating warehouses
  const participatingUrls = routing.participants.map((p) => p.url);

  // ── CREATE TRANSACTION RECORD ─────────────────────────────
  const transaction = await Transaction.create({
    transactionId,
    productId,
    quantity,
    state: "PREPARING",
    participants: routing.participants.map((p) => ({
      warehouseUrl: p.url,
      warehouseId: p.warehouseId,
      vote: null,
      acknowledged: false,
      quantity: p.quantity, // per-warehouse quantity for split orders
    })),
    prepareStartedAt: new Date(),
  });

  // ── PHASE 1: PREPARE ──────────────────────────────────────
  // For split orders each warehouse gets ITS OWN quantity, not the total
  // For single fulfillment it is just the full quantity to one warehouse
  console.log("\n-- PHASE 1: PREPARE");

  await sendLog({
    transactionId,
    eventType: "PREPARE_SENT",
    status: "PENDING",
    message: `Sending PREPARE to ${routing.participants.length} of ${allWarehouseUrls.length} warehouses (${routing.strategy})`,
    metadata: { participants: routing.participants },
  });

  // Build prepare promises — each warehouse gets its own quantity
  const preparePromises = routing.participants.map((p) =>
    sendPrepareToOne(p.url, { transactionId, productId, quantity: p.quantity })
  );

  const settledResults = await Promise.allSettled(preparePromises);

  const voteResults = settledResults.map((result, index) => {
    const participant = routing.participants[index];
    if (result.status === "fulfilled") {
      return result.value;
    }
    return {
      warehouseUrl: participant.url,
      warehouseId: participant.warehouseId,
      vote: "NO",
      reason: result.reason?.message || "Unknown error",
    };
  });

  // Record votes
  transaction.prepareFinishedAt = new Date();
  for (const result of voteResults) {
    const participant = transaction.participants.find(
      (p) => p.warehouseUrl === result.warehouseUrl
    );
    if (participant) {
      participant.vote = result.vote;
      participant.warehouseId = result.warehouseId || result.warehouseUrl;
      participant.reason = result.reason || "";
    }
  }

  const allYes = voteResults.every((r) => r.vote === "YES");
  const noVoters = voteResults.filter((r) => r.vote === "NO");

  console.log(`\n-- DECISION`);
  console.log(`   Votes: ${voteResults.map((r) => `${r.warehouseId}=${r.vote}`).join(", ")}`);
  console.log(`   Decision: ${allYes ? "COMMIT" : "ABORT"}`);

  if (allYes) {
    return await executeCommit(transaction, participatingUrls);
  }

  const abortReason = noVoters
    .map((r) => `${r.warehouseId}: ${r.reason || "voted NO"}`)
    .join("; ");

  return await executeAbort(transaction, participatingUrls, abortReason);
};

// ─────────────────────────────────────────────
// Helper: send PREPARE to a single warehouse
// ─────────────────────────────────────────────
const sendPrepareToOne = async (warehouseUrl, { transactionId, productId, quantity }) => {
  try {
    const { warehouseClient } = await import("../config/axiosConfig.js");
    const response = await warehouseClient.post(`${warehouseUrl}/prepare`, {
      transactionId,
      productId,
      quantity,
    });
    const { vote, warehouseId, reason, availableAfterLock } = response.data;
    console.log(`  ${vote === "YES" ? "YES" : "NO"} ${warehouseUrl} voted ${vote}`);
    return { warehouseUrl, warehouseId: warehouseId || warehouseUrl, vote, reason: reason || "", availableAfterLock };
  } catch (err) {
    const isTimeout = err.code === "ECONNABORTED";
    const reason = isTimeout
      ? `Timeout after ${process.env.PREPARE_TIMEOUT_MS || 15000}ms`
      : err.response
        ? `HTTP ${err.response.status}: ${err.response.data?.error || err.message}`
        : `Connection failed: ${err.message}`;
    console.error(`  NO ${warehouseUrl} -- ${reason}`);
    return { warehouseUrl, warehouseId: warehouseUrl, vote: "NO", reason };
  }
};

// ─────────────────────────────────────────────
// PHASE 2a: Execute COMMIT
// ─────────────────────────────────────────────
const executeCommit = async (transaction, warehouseUrls) => {
  transaction.state = "COMMITTING";
  transaction.decision = "COMMIT";
  transaction.decisionMadeAt = new Date();
  await transaction.save();

  // CRASH SIMULATION
  if (process.env.SIMULATE_CRASH === "true") {
    console.log("\n SIMULATED CRASH after COMMIT decision, before broadcast!");
    console.log("Warehouses are STUCK in PREPARED state -- 2PC Blocking Problem.");
    process.exit(1);
  }

  await sendLog({
    transactionId: transaction.transactionId,
    eventType: "COMMIT_SENT",
    status: "SUCCESS",
    message: "All warehouses voted YES -- broadcasting COMMIT",
    metadata: { participants: warehouseUrls },
  });

  const ackResults = await sendCommitToAll(warehouseUrls, {
    transactionId: transaction.transactionId,
  });

  for (const ack of ackResults) {
    const participant = transaction.participants.find(
      (p) => p.warehouseUrl === ack.warehouseUrl
    );
    if (participant) {
      participant.acknowledged = ack.acknowledged;
      if (ack.reason) participant.reason = ack.reason;
    }
  }

  const allAcked = ackResults.every((r) => r.acknowledged);
  transaction.routingStrategy = transaction.participants.length === 1 ? "SINGLE" : "SPLIT";
  transaction.state = "COMMITTED";
  transaction.completedAt = new Date();
  await transaction.save();

  await sendLog({
    transactionId: transaction.transactionId,
    eventType: "TRANSACTION_COMMITTED",
    status: "SUCCESS",
    message: allAcked
      ? "Transaction fully committed -- all warehouses acknowledged"
      : "Transaction committed -- some warehouses did not ACK",
    metadata: {
      productId: transaction.productId,
      quantity: transaction.quantity,
      allAcknowledged: allAcked,
    },
  });

  console.log(`\nTRANSACTION COMMITTED: ${transaction.transactionId}`);

  return {
    success: true,
    decision: "COMMIT",
    transactionId: transaction.transactionId,
    productId: transaction.productId,
    quantity: transaction.quantity,
    routingStrategy: transaction.participants.length === 1 ? "SINGLE" : "SPLIT",
    fulfillment: transaction.participants.map((p) => ({
      warehouseId: p.warehouseId,
      quantity: p.quantity,
    })),
    participants: transaction.participants,
    allAcknowledged: allAcked,
  };
};

// ─────────────────────────────────────────────
// PHASE 2b: Execute ABORT
// ─────────────────────────────────────────────
const executeAbort = async (transaction, warehouseUrls, abortReason) => {
  transaction.state = "ABORTING";
  transaction.decision = "ABORT";
  transaction.abortReason = abortReason;
  transaction.decisionMadeAt = new Date();
  await transaction.save();

  await sendLog({
    transactionId: transaction.transactionId,
    eventType: "ABORT_SENT",
    status: "FAILURE",
    message: `Aborting transaction -- ${abortReason}`,
    metadata: { abortReason, participants: warehouseUrls },
  });

  const ackResults = await sendAbortToAll(warehouseUrls, {
    transactionId: transaction.transactionId,
  });

  for (const ack of ackResults) {
    const participant = transaction.participants.find(
      (p) => p.warehouseUrl === ack.warehouseUrl
    );
    if (participant) participant.acknowledged = ack.acknowledged;
  }

  transaction.state = "ABORTED";
  transaction.completedAt = new Date();
  await transaction.save();

  await sendLog({
    transactionId: transaction.transactionId,
    eventType: "TRANSACTION_ABORTED",
    status: "FAILURE",
    message: `Transaction aborted -- ${abortReason}`,
    metadata: {
      abortReason,
      productId: transaction.productId,
      quantity: transaction.quantity,
    },
  });

  console.log(`\nTRANSACTION ABORTED: ${transaction.transactionId}`);
  console.log(`   Reason: ${abortReason}`);

  return {
    success: false,
    decision: "ABORT",
    transactionId: transaction.transactionId,
    abortReason,
    participants: transaction.participants,
  };
};