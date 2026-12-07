// src/routes/logRoutes.js
//
// PURPOSE: Maps HTTP method + URL → controller function.
// Routes are the "address book" of your API.
// They should stay thin — only routing, no business logic.
//
// ROUTE DESIGN:
//   POST   /log
//   GET    /logs
//   GET    /logs/transaction/:transactionId

import express from "express";

import {
  createLog,
  getLogs,
  getLogsByTransaction,
} from "../controllers/logController.js";

const router = express.Router();

// ─────────────────────────────────────────────
// POST /log
// Create a new log entry
// ─────────────────────────────────────────────
router.post("/log", createLog);

// ─────────────────────────────────────────────
// GET /logs
// Retrieve logs with optional query filters
// Example:
//   /logs?status=ERROR
//   /logs?serviceName=warehouse-a
// ─────────────────────────────────────────────
router.get("/logs", getLogs);

// ─────────────────────────────────────────────
// GET /logs/transaction/:transactionId
// Get complete timeline for one transaction
// ─────────────────────────────────────────────
router.get(
  "/logs/transaction/:transactionId",
  getLogsByTransaction
);

export default router;