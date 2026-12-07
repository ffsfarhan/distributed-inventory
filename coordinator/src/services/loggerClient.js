// src/services/loggerClient.js
//
// PURPOSE: Send coordinator-side audit events to the Logger Service.
// Same pattern as the warehouse loggerClient — fire-and-forget.
// Logging failures never block transaction progress.

import { loggerClient } from "../config/axiosConfig.js";

const sendLog = async ({ transactionId, eventType, status, message, metadata }) => {
  try {
    await loggerClient.post("/api/log", {
      transactionId,
      serviceName: "coordinator",
      eventType,
      status,
      message: message || "",
      metadata: metadata || {},
    });
  } catch (err) {
    // Never throw — logging is observability, not correctness
    console.warn(`⚠️  [coordinator] Logger unreachable: ${err.message}`);
  }
};

export default sendLog;
