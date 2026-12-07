import express from "express";
import cors from "cors";

import logRoutes from "./routes/logRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();

// ─────────────────────────────────────────────
// Global Middleware
// ─────────────────────────────────────────────

app.use(cors());

app.use(express.json());

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ─────────────────────────────────────────────
// Health Check
// ─────────────────────────────────────────────

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "logger-service",
    timestamp: new Date().toISOString(),
  });
});

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────

app.use("/api", logRoutes);

// ─────────────────────────────────────────────
// Error Handlers
// ─────────────────────────────────────────────

app.use(notFound);
app.use(errorHandler);

export default app;