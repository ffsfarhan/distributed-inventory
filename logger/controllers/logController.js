// src/controllers/logController.js
//
// PURPOSE: Contains the actual business logic for each route.
// Controllers are the "C" in MVC (Model-View-Controller).
//
// RULE: Controllers should:
//   ✅ Validate incoming data
//   ✅ Call the Model to read/write data
//   ✅ Send back a response
//   ❌ NOT contain raw database queries inline (use the Model)
//   ❌ NOT contain route definitions (that's the router's job)
//
// WHY SEPARATE FROM ROUTES?
// If you put logic inside routes, files become huge and untestable.
// Controllers let you unit-test business logic without spinning up Express.

import Log from "../models/Log.js";

// ─────────────────────────────────────────────
// POST /log
// Create a new log entry
// Called by: coordinator, warehouse services, etc.
// ─────────────────────────────────────────────
const createLog = async (req, res) => {
  try {
    const {
      transactionId,
      serviceName,
      eventType,
      status,
      message,
      metadata,
    } = req.body;

    // Basic validation
    if (!transactionId || !serviceName || !eventType || !status) {
      return res.status(400).json({
        success: false,
        error:
          "Missing required fields: transactionId, serviceName, eventType, status",
      });
    }

    // Create and save log
    const log = await Log.create({
      transactionId,
      serviceName,
      eventType,
      status,
      message: message || "",
      metadata: metadata || {},
    });

    console.log(
      `📝 [${log.eventType}] tx:${log.transactionId} from:${log.serviceName}`
    );

    return res.status(201).json({
      success: true,
      data: log,
    });
  } catch (error) {
    // Handle mongoose validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);

      return res.status(400).json({
        success: false,
        error: "Validation failed",
        details: messages,
      });
    }

    console.error("❌ createLog error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Internal server error while creating log",
    });
  }
};

// ─────────────────────────────────────────────
// GET /logs
// Retrieve logs with optional filters
// ─────────────────────────────────────────────
const getLogs = async (req, res) => {
  try {
    const {
      transactionId,
      serviceName,
      eventType,
      status,
      limit,
    } = req.query;

    // Build filter dynamically
    const filter = {};

    if (transactionId) filter.transactionId = transactionId;
    if (serviceName) filter.serviceName = serviceName;
    if (eventType) filter.eventType = eventType;
    if (status) filter.status = status;

    // Safe result limit
    const maxResults = parseInt(limit) || 100;
    const safeLimit = Math.min(maxResults, 500);

    // Query logs
    const logs = await Log.find(filter)
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean();

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    console.error("❌ getLogs error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Internal server error while fetching logs",
    });
  }
};

// ─────────────────────────────────────────────
// GET /logs/transaction/:transactionId
// Retrieve all logs for one transaction
// ─────────────────────────────────────────────
const getLogsByTransaction = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const logs = await Log.find({ transactionId })
      .sort({ createdAt: 1 })
      .lean();

    if (logs.length === 0) {
      return res.status(404).json({
        success: false,
        error: `No logs found for transactionId: ${transactionId}`,
      });
    }

    return res.status(200).json({
      success: true,
      transactionId,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    console.error("❌ getLogsByTransaction error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Internal server error while fetching transaction logs",
    });
  }
};

export {
  createLog,
  getLogs,
  getLogsByTransaction,
};