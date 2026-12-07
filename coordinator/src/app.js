// src/app.js
//
// PURPOSE: Configure Express — middleware, routes, error handlers.
// Same pattern as warehouse/app.js for consistency across services.

import express from "express";
import cors from "cors";
import transactionRoutes from "./routes/transactionRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();

// ─── Global Middleware ───────────────────────
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] [coordinator] ${req.method} ${req.path}`);
  next();
});

// ─── Health Check ────────────────────────────
// Also shows which warehouses this coordinator knows about
app.get("/health", (req, res) => {
  const warehouses = (process.env.WAREHOUSE_URLS || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  res.status(200).json({
    status: "ok",
    service: "coordinator",
    warehouses,
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ──────────────────────────────
app.use("/", transactionRoutes);

// ─── Error Handling ──────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
