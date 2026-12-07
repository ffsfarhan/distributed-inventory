// src/controllers/twoPhaseCommitController.js
//
// PURPOSE: HTTP layer for 2PC operations.
// Validates the request body, calls the service layer, returns the response.
//
// CONTROLLER RULE: No business logic here.
// The controller's job is translation:
//   HTTP Request → validated params → service call → HTTP Response
//
// All the real 2PC logic lives in twoPhaseCommitService.js

import * as tpcService from "../services/twoPhaseCommitService.js";

const WAREHOUSE_ID = process.env.WAREHOUSE_ID || "warehouse-unknown";

// ─────────────────────────────────────────────
// POST /prepare
// Body: { transactionId, productId, quantity }
// Response: { vote: "YES" | "NO", ... }
// ─────────────────────────────────────────────
export const handlePrepare = async (req, res) => {
  try {
    const { transactionId, productId, quantity } = req.body;

    if (!transactionId || !productId || !quantity) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: transactionId, productId, quantity",
      });
    }

    if (typeof quantity !== "number" || quantity < 1) {
      return res.status(400).json({
        success: false,
        error: "quantity must be a positive number",
      });
    }

    const result = await tpcService.prepare({ transactionId, productId, quantity });

    return res.status(200).json({
      success: true,
      warehouseId: WAREHOUSE_ID,
      ...result,
    });
  } catch (err) {
    console.error(`❌ [${WAREHOUSE_ID}] PREPARE error:`, err.message);
    return res.status(500).json({
      success: false,
      vote: "NO", // On internal error, always vote NO to be safe
      error: "Internal error during PREPARE phase",
    });
  }
};

// ─────────────────────────────────────────────
// POST /commit
// Body: { transactionId }
// Response: { success: true, committed: { productId, quantity } }
// ─────────────────────────────────────────────
export const handleCommit = async (req, res) => {
  try {
    const { transactionId } = req.body;

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        error: "Missing required field: transactionId",
      });
    }

    const result = await tpcService.commit({ transactionId });

    return res.status(result.success ? 200 : 409).json({
      success: result.success,
      warehouseId: WAREHOUSE_ID,
      ...result,
    });
  } catch (err) {
    console.error(`❌ [${WAREHOUSE_ID}] COMMIT error:`, err.message);
    return res.status(500).json({
      success: false,
      error: "Internal error during COMMIT phase",
    });
  }
};

// ─────────────────────────────────────────────
// POST /abort
// Body: { transactionId }
// Response: { success: true, released: { productId, quantity } }
// ─────────────────────────────────────────────
export const handleAbort = async (req, res) => {
  try {
    const { transactionId } = req.body;

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        error: "Missing required field: transactionId",
      });
    }

    const result = await tpcService.abort({ transactionId });

    return res.status(200).json({
      success: true,
      warehouseId: WAREHOUSE_ID,
      ...result,
    });
  } catch (err) {
    console.error(`❌ [${WAREHOUSE_ID}] ABORT error:`, err.message);
    return res.status(500).json({
      success: false,
      error: "Internal error during ABORT phase",
    });
  }
};
