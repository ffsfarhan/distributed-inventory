// src/config/db.js
//
// PURPOSE: Connect this warehouse node to its own MongoDB database.
//
// KEY DISTRIBUTED SYSTEMS CONCEPT — DATA ISOLATION:
// Each warehouse has its own database, not a shared one.
// This mirrors how real distributed systems work — each node
// owns its data. The coordinator never touches the database
// directly; it only sends commands and collects votes.
//
// If Warehouse-A's database goes down, Warehouse-B and C still run.
// That's fault isolation — failures don't cascade.

import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(
      `✅ [${process.env.WAREHOUSE_ID}] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
    );
  } catch (error) {
    console.error(
      `❌ [${process.env.WAREHOUSE_ID}] MongoDB connection failed: ${error.message}`
    );
    process.exit(1);
  }
};

export default connectDB;
