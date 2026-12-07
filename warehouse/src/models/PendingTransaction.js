// src/models/PendingTransaction.js
//
// PURPOSE: Records every 2PC transaction this warehouse is involved in.
//
// ─────────────────────────────────────────────────────────────
// KEY DISTRIBUTED SYSTEMS CONCEPT — TRANSACTION LOG / WAL:
//
// In real databases, this is called a Write-Ahead Log (WAL).
// Before doing anything, you write what you're ABOUT to do.
// If the system crashes mid-transaction, on recovery you read
// the log and either finish or undo the operation.
//
// Our PendingTransaction model serves a similar role:
//   - On PREPARE: create a record with state="PREPARED"
//   - On COMMIT: update state="COMMITTED", deduct inventory
//   - On ABORT:  update state="ABORTED", release lock
//
// Without this, if the warehouse crashes between PREPARE and COMMIT,
// the lock would never be released and inventory would be frozen.
// With this log, a recovery process could scan PREPARED transactions
// and ask the coordinator what to do.
//
// STATE MACHINE:
//   PREPARED → COMMITTED (happy path)
//   PREPARED → ABORTED   (coordinator said abort, or any warehouse voted NO)
// ─────────────────────────────────────────────────────────────

import mongoose from "mongoose";

const pendingTransactionSchema = new mongoose.Schema(
  {
    // Globally unique transaction ID assigned by the coordinator
    transactionId: {
      type: String,
      required: [true, "transactionId is required"],
      unique: true, // One record per transaction per warehouse
      trim: true,
      index: true,
    },

    // Which product is being transacted
    productId: {
      type: String,
      required: [true, "productId is required"],
      trim: true,
    },

    // How many units are being reserved/moved
    quantity: {
      type: Number,
      required: [true, "quantity is required"],
      min: [1, "quantity must be at least 1"],
    },

    // The 2PC state machine — only these three values are valid
    state: {
      type: String,
      enum: {
        values: ["PREPARED", "COMMITTED", "ABORTED"],
        message: "state must be PREPARED, COMMITTED, or ABORTED",
      },
      default: "PREPARED",
      index: true,
    },
  },
  {
    timestamps: true, // createdAt = when PREPARE was received, updatedAt = when COMMIT/ABORT arrived
  }
);

export default mongoose.model("PendingTransaction", pendingTransactionSchema);
