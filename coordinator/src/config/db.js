// src/config/db.js
//
// PURPOSE: Connect the coordinator to its own MongoDB.
//
// WHY DOES THE COORDINATOR NEED ITS OWN DATABASE?
// The coordinator must persist transaction state DURABLY.
// If the coordinator crashes mid-transaction (after sending PREPARE
// but before sending COMMIT), it needs to recover and finish the job.
//
// On restart, it reads its own DB:
//   - Transactions in PREPARING state → re-send PREPARE or ABORT
//   - Transactions in COMMITTING state → re-send COMMIT (already decided)
//   - Transactions in ABORTING state → re-send ABORT
//
// This is called the "coordinator recovery protocol" and it's what
// makes 2PC recoverable after crashes (though not perfectly — that's
// why Three-Phase Commit exists, but 2PC is good enough for this course).

import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ [coordinator] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ [coordinator] MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
