// src/controllers/transactionController.js
//
// PURPOSE: HTTP layer — validates requests, calls the 2PC service, returns responses.
// Controllers stay thin. All 2PC logic lives in twoPhaseCommitService.js.

import { executePurchaseTransaction } from "../services/twoPhaseCommitService.js";
import Transaction from "../models/Transaction.js";

// ─────────────────────────────────────────────
// POST /transaction/purchase
// Triggers a full 2PC transaction across all warehouses
// Body: { productId, quantity }
// ─────────────────────────────────────────────
export const startPurchaseTransaction = async (req, res) => {
  try {
    const { productId, quantity } = req.body;

    // Input validation
    if (!productId || !quantity) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: productId, quantity",
      });
    }

    if (typeof quantity !== "number" || quantity < 1 || !Number.isInteger(quantity)) {
      return res.status(400).json({
        success: false,
        error: "quantity must be a positive integer",
      });
    }

    // Execute the full 2PC protocol — this is async and may take several seconds
    // (it waits for all warehouse responses)
    const result = await executePurchaseTransaction({ productId, quantity });

    // Return 200 whether committed or aborted — both are valid outcomes.
    // The `decision` field tells the client what happened.
    // A 500 would mean something unexpected crashed — not a business-level abort.
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error("❌ [coordinator] Unexpected error in startPurchaseTransaction:", err.message);
    return res.status(500).json({
      success: false,
      error: "Internal coordinator error",
      detail: err.message,
    });
  }
};

// ─────────────────────────────────────────────
// GET /transactions
// List all transactions with optional state filter
// Query: ?state=COMMITTED | ABORTED | PREPARING | etc.
// ─────────────────────────────────────────────
export const getAllTransactions = async (req, res) => {
  try {
    const { state, limit } = req.query;
    const filter = {};
    if (state) filter.state = state;

    const safeLimit = Math.min(parseInt(limit) || 50, 200);

    const transactions = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean();

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (err) {
    console.error("❌ [coordinator] getAllTransactions error:", err.message);
    return res.status(500).json({ success: false, error: "Failed to fetch transactions" });
  }
};

// ─────────────────────────────────────────────
// GET /transactions/:transactionId
// Get the full detail of one specific transaction
// Useful for debugging a specific 2PC run
// ─────────────────────────────────────────────
export const getTransactionById = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const transaction = await Transaction.findOne({ transactionId }).lean();

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: `Transaction not found: ${transactionId}`,
      });
    }

    return res.status(200).json({
      success: true,
      transaction,
    });
  } catch (err) {
    console.error("❌ [coordinator] getTransactionById error:", err.message);
    return res.status(500).json({ success: false, error: "Failed to fetch transaction" });
  }
};
