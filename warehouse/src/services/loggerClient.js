// src/services/loggerClient.js
//
// PURPOSE: Sends log events to the centralized Logger Service via HTTP.
//
// WHY A SEPARATE LOGGER SERVICE?
// In a distributed system, each node (warehouse-a, warehouse-b, etc.)
// runs independently. If each wrote logs to its own file, you'd have
// to SSH into 3+ machines to trace one transaction.
//
// A centralized logger means: one query → full transaction timeline.
// This is the same principle behind tools like Datadog, Splunk, etc.
//
// WHY NOT CRASH IF LOGGING FAILS?
// Logging is an OBSERVABILITY concern, not a correctness concern.
// If the logger service is down, the warehouse should still be able
// to COMMIT and ABORT — those affect real inventory.
// We log failures to console and move on (fire-and-forget).

const LOGGER_URL = process.env.LOGGER_URL || "http://localhost:4000";
const WAREHOUSE_ID = process.env.WAREHOUSE_ID || "warehouse-unknown";

const sendLog = async ({ transactionId, eventType, status, message, metadata }) => {
  try {
    const response = await fetch(`${LOGGER_URL}/api/log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transactionId,
        serviceName: WAREHOUSE_ID,
        eventType,
        status,
        message: message || "",
        metadata: metadata || {},
      }),
    });

    if (!response.ok) {
      // Logger returned an error — warn but don't throw
      console.warn(`⚠️  Logger responded with ${response.status} — continuing`);
    }
  } catch (err) {
    // Logger is unreachable — warn but don't crash the warehouse
    console.warn(`⚠️  Could not reach logger service: ${err.message}`);
  }
};

export default sendLog;