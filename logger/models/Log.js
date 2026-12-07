// src/models/Log.js
//
// PURPOSE: Defines the shape of a log document in MongoDB.
// Mongoose schemas enforce structure — MongoDB is schema-less by default,
// but in a distributed system you NEED consistent log structure.
//
// WHAT IS A SCHEMA?
// Think of it like a contract: "every log document MUST have these fields
// with these types." Mongoose rejects documents that don't match.
//
// WHAT IS A MODEL?
// A model is the actual class you use to create/read/update/delete
// documents. Schema = blueprint. Model = the thing you actually use.

import mongoose from "mongoose";

const logSchema = new mongoose.Schema(
  {
    // transactionId: Links this log entry to a distributed transaction
    transactionId: {
      type: String,
      required: [true, "transactionId is required"],
      trim: true,
      index: true,
    },

    // serviceName: Which service generated this log?
    serviceName: {
      type: String,
      required: [true, "serviceName is required"],
      trim: true,
      index: true,
    },

    // eventType: What happened?
    eventType: {
      type: String,
      required: [true, "eventType is required"],

      enum: [
        "TRANSACTION_STARTED",
        "PREPARE_SENT",
        "VOTE_YES",
        "VOTE_NO",
        "COMMIT_SENT",
        "ABORT_SENT",
        "COMMIT_ACK",
        "ABORT_ACK",
        "TRANSACTION_COMMITTED",
        "TRANSACTION_ABORTED",
        "ERROR",
      ],

      index: true,
    },

    // status: Current result state
    status: {
      type: String,
      required: [true, "status is required"],

      enum: ["SUCCESS", "FAILURE", "PENDING", "ERROR"],
    },

    // Optional human-readable message
    message: {
      type: String,
      trim: true,
      default: "",
    },

    // Flexible metadata object
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    // Automatically creates:
    // createdAt
    // updatedAt
    timestamps: true,
  }
);

// Compound index for fast transaction timeline queries
logSchema.index({ transactionId: 1, createdAt: 1 });

// Create model
const Log = mongoose.model("Log", logSchema);

export default Log;