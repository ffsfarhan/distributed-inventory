// src/config/axiosConfig.js
//
// PURPOSE: Create pre-configured Axios instances for calling warehouses and logger.
//
// WHY NOT USE fetch() LIKE THE WAREHOUSE DID?
// Axios gives us:
//   1. Built-in timeout support (fetch needs AbortController boilerplate)
//   2. Automatic JSON parsing of responses
//   3. Structured error objects with response/request/config info
//   4. Easy to create instances with shared base config
//
// WHY TIMEOUTS MATTER IN DISTRIBUTED SYSTEMS:
// Without timeouts, a slow/crashed warehouse would make the coordinator
// wait forever — blocking the entire transaction and all future ones.
//
// In 2PC, a timeout on PREPARE = treat it as a NO vote → ABORT.
// A timeout on COMMIT = retry (we already decided to commit, we must finish).
//
// This asymmetry is intentional: before the decision, be cautious (abort).
// After the decision, be persistent (keep retrying commit).

import axios from "axios";

// Instance for calling warehouses during PREPARE phase
// Shorter timeout — we want fast NO votes if a warehouse is slow
export const warehouseClient = axios.create({
  timeout: parseInt(process.env.PREPARE_TIMEOUT_MS) || 15000,
  headers: { "Content-Type": "application/json" },
});

// Instance for calling warehouses during COMMIT/ABORT phase
// Can have a longer timeout — we've already decided, we must finish
export const commitClient = axios.create({
  timeout: parseInt(process.env.COMMIT_TIMEOUT_MS) || 15000,
  headers: { "Content-Type": "application/json" },
});

// Instance for calling the logger service
// Logger failures should never block transaction progress
export const loggerClient = axios.create({
  baseURL: process.env.LOGGER_URL || "http://localhost:4000",
  timeout: 3000,
  headers: { "Content-Type": "application/json" },
});
