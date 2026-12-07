// src/api/client.js
//
// PURPOSE: All HTTP calls to backend services live here.
// Components never call axios directly — they call these functions.
//
// WHY A SERVICE LAYER?
// If the coordinator URL changes, you update ONE file — not every component.
// It also makes it easy to add auth headers, error interceptors, etc. later.

import axios from "axios";

// ─── Base Clients ────────────────────────────────────────────
// Change these to match your running services
const coordinatorAPI = axios.create({
  baseURL: "http://localhost:3001",
  timeout: 15000, // 15s — transactions can take a while (prepare + commit round trips)
  headers: { "Content-Type": "application/json" },
});

const loggerAPI = axios.create({
  baseURL: "http://localhost:4000",
  timeout: 5000,
  headers: { "Content-Type": "application/json" },
});

// ─── Coordinator Calls ───────────────────────────────────────

// POST /transaction/purchase — triggers a full 2PC transaction
export const submitPurchase = async ({ productId, quantity }) => {
  const response = await coordinatorAPI.post("/transaction/purchase", {
    productId,
    quantity,
  });
  return response.data;
};

// GET /transactions — list all transactions, newest first
export const fetchTransactions = async (state = "") => {
  const params = state ? { state } : {};
  const response = await coordinatorAPI.get("/transactions", { params });
  return response.data;
};

// GET /transactions/:id — full detail for one transaction
export const fetchTransactionById = async (transactionId) => {
  const response = await coordinatorAPI.get(`/transactions/${transactionId}`);
  return response.data;
};

// GET /health — coordinator health + warehouse list
export const fetchCoordinatorHealth = async () => {
  const response = await coordinatorAPI.get("/health");
  return response.data;
};

// ─── Warehouse Health Calls ──────────────────────────────────

// Check health of individual warehouse nodes
// We call each one independently — if one is down, others still show status
export const fetchWarehouseHealth = async (warehouseUrl) => {
  const response = await axios.get(`${warehouseUrl}/health`, { timeout: 3000 });
  return response.data;
};

export const fetchWarehouseInventory = async (warehouseUrl) => {
  const response = await axios.get(`${warehouseUrl}/inventory`, { timeout: 3000 });
  return response.data;
};

// ─── Logger Calls ────────────────────────────────────────────

// GET /logs — all logs, with optional filters
export const fetchLogs = async ({ transactionId, eventType, limit = 100 } = {}) => {
  const params = {};
  if (transactionId) params.transactionId = transactionId;
  if (eventType) params.eventType = eventType;
  params.limit = limit;
  const response = await loggerAPI.get("/api/logs", { params });
  return response.data;
};

// GET /logs/transaction/:id — full timeline for one transaction
export const fetchLogsByTransaction = async (transactionId) => {
  const response = await loggerAPI.get(`/api/logs/transaction/${transactionId}`);
  return response.data;
};
