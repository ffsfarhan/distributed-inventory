// src/routes/transactionRoutes.js
//
// Maps transaction endpoints to controller functions.
//
// ROUTE DESIGN RATIONALE:
//   POST /transaction/purchase  → trigger a new 2PC transaction
//   GET  /transactions          → list all past transactions (history/audit)
//   GET  /transactions/:id      → inspect one transaction in detail

import { Router } from "express";
import {
  startPurchaseTransaction,
  getAllTransactions,
  getTransactionById,
} from "../controllers/transactionController.js";

const router = Router();

// Trigger a new distributed purchase transaction
router.post("/transaction/purchase", startPurchaseTransaction);

// Transaction history — useful for the frontend dashboard
router.get("/transactions", getAllTransactions);

// Single transaction detail — full participant vote breakdown
router.get("/transactions/:transactionId", getTransactionById);

export default router;
