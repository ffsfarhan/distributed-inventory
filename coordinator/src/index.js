// src/index.js
//
// PURPOSE: Load env, connect DB, start server.
// Uses top-level await (requires "type": "module" in package.json).

import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 3001;

const warehouses = (process.env.WAREHOUSE_URLS || "")
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);

await connectDB();

app.listen(PORT, () => {
  console.log("─────────────────────────────────────────────────────");
  console.log(`🎯 COORDINATOR SERVICE running on port ${PORT}`);
  console.log(`📦 MongoDB: ${process.env.MONGO_URI}`);
  console.log(`🏭 Warehouses (${warehouses.length}):`);
  warehouses.forEach((w) => console.log(`   • ${w}`));
  console.log(`🌐 Health:      http://localhost:${PORT}/health`);
  console.log(`🚀 Purchase:    POST http://localhost:${PORT}/transaction/purchase`);
  console.log(`📋 History:     GET  http://localhost:${PORT}/transactions`);
  console.log("─────────────────────────────────────────────────────");
});

process.on("unhandledRejection", (err) => {
  console.error("💥 [coordinator] Unhandled Rejection:", err.message);
  process.exit(1);
});
