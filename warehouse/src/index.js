// src/index.js
//
// PURPOSE: Load env, connect DB, start server.
// With "type": "module" in package.json, we can use top-level await
// which makes async startup code much cleaner than wrapping in a function.

import "dotenv/config"; // ES module equivalent of require("dotenv").config()
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5001;
const WAREHOUSE_ID = process.env.WAREHOUSE_ID || "warehouse-unknown";

// Connect to this warehouse's MongoDB, then start listening
await connectDB();

app.listen(PORT, () => {
  console.log("─────────────────────────────────────────────────");
  console.log(`🏭 ${WAREHOUSE_ID.toUpperCase()} running on port ${PORT}`);
  console.log(`📦 MongoDB: ${process.env.MONGO_URI}`);
  console.log(`🌐 Health:    http://localhost:${PORT}/health`);
  console.log(`📋 Inventory: http://localhost:${PORT}/inventory`);
  console.log(`🌱 Seed:      http://localhost:${PORT}/inventory/seed`);
  console.log(`🔵 Prepare:   http://localhost:${PORT}/prepare`);
  console.log(`✅ Commit:    http://localhost:${PORT}/commit`);
  console.log(`🔴 Abort:     http://localhost:${PORT}/abort`);
  console.log("─────────────────────────────────────────────────");
});

// Handle unexpected errors after startup
process.on("unhandledRejection", (err) => {
  console.error(`💥 [${WAREHOUSE_ID}] Unhandled Rejection:`, err.message);
  process.exit(1);
});
