// src/app.js
//
// PURPOSE: Configure and export the Express app.
// Separate from index.js so tests can import the app without starting a server.

import express from "express";
import cors from "cors";
import tpcRoutes from "./routes/twoPhaseCommitRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();
const WAREHOUSE_ID = process.env.WAREHOUSE_ID || "warehouse-unknown";

// ─── Global Middleware ───────────────────────
app.use(cors());
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] [${WAREHOUSE_ID}] ${req.method} ${req.path}`);
  next();
});

// ─── Health Check ────────────────────────────
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    warehouseId: WAREHOUSE_ID,
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ──────────────────────────────
// 2PC participant endpoints (called by coordinator)
app.use("/", tpcRoutes);

// Inventory endpoints (viewing stock and seeding data)
app.use("/inventory", inventoryRoutes);

// ─── Error Handling (must be last) ───────────
app.use(notFound);
app.use(errorHandler);

export default app;
