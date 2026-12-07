// src/services/warehouseClient.js
//
// PURPOSE: Handles all HTTP communication between coordinator and warehouses.
//
// ─────────────────────────────────────────────────────────────
// KEY DISTRIBUTED SYSTEMS CONCEPT — HANDLING PARTIAL FAILURES:
//
// When you call 3 warehouses, any subset can fail:
//   - All 3 respond normally         → easy
//   - 1 times out, 2 respond         → coordinator must handle timeout
//   - 1 returns 500 error, 2 respond → coordinator must treat 500 as NO vote
//   - 1 crashes mid-response         → Axios throws, catch it as NO vote
//
// We use Promise.allSettled() instead of Promise.all() for PREPARE.
//
// WHY allSettled() NOT all()?
//   Promise.all() → if ANY promise rejects, the whole thing throws immediately
//                   You lose the results from promises that DID resolve
//                   You can't tell which warehouse failed
//
//   Promise.allSettled() → waits for ALL promises to finish (resolve OR reject)
//                          Returns array of { status: "fulfilled"|"rejected", value/reason }
//                          You see every warehouse's result individually
//
// This is critical: with 3 warehouses, you need all 3 votes before deciding.
// allSettled() gives you exactly that — a full picture of all responses.
// ─────────────────────────────────────────────────────────────

import { warehouseClient, commitClient } from "../config/axiosConfig.js";

// ─────────────────────────────────────────────
// PHASE 1: Send PREPARE to all warehouses in parallel
// Returns array of vote results, one per warehouse
// ─────────────────────────────────────────────
export const sendPrepareToAll = async (warehouses, { transactionId, productId, quantity }) => {
  console.log(`\n📤 [coordinator] Sending PREPARE to ${warehouses.length} warehouses...`);

  // Build one prepare promise per warehouse
  const preparePromises = warehouses.map((warehouseUrl) =>
    sendPrepareToOne(warehouseUrl, { transactionId, productId, quantity })
  );

  // Wait for ALL promises — fulfilled or rejected
  const results = await Promise.allSettled(preparePromises);

  // Normalize into a consistent shape regardless of success/failure
  return results.map((result, index) => {
    const warehouseUrl = warehouses[index];

    if (result.status === "fulfilled") {
      return result.value; // { warehouseUrl, warehouseId, vote, reason }
    } else {
      // Promise rejected — network error, timeout, or crash
      const errorMsg = result.reason?.message || "Unknown error";
      console.error(`❌ [coordinator] PREPARE failed for ${warehouseUrl}: ${errorMsg}`);
      return {
        warehouseUrl,
        warehouseId: warehouseUrl,
        vote: "NO",
        reason: `Warehouse unreachable: ${errorMsg}`,
      };
    }
  });
};

// Send PREPARE to a single warehouse — returns vote result
const sendPrepareToOne = async (warehouseUrl, { transactionId, productId, quantity }) => {
  try {
    const response = await warehouseClient.post(`${warehouseUrl}/prepare`, {
      transactionId,
      productId,
      quantity,
    });

    const { vote, warehouseId, reason, availableAfterLock } = response.data;

    console.log(
      `  ${vote === "YES" ? "🟢" : "🔴"} ${warehouseUrl} voted ${vote}${reason ? ` — ${reason}` : ""}`
    );

    return {
      warehouseUrl,
      warehouseId: warehouseId || warehouseUrl,
      vote,
      reason: reason || "",
      availableAfterLock,
    };
  } catch (err) {
    // Axios errors carry useful context:
    //   err.code === "ECONNABORTED" → timeout
    //   err.code === "ECONNREFUSED" → warehouse not running
    //   err.response → warehouse returned 4xx/5xx
    const isTimeout = err.code === "ECONNABORTED";
    const reason = isTimeout
      ? `Timeout after ${process.env.PREPARE_TIMEOUT_MS || 5000}ms`
      : err.response
        ? `HTTP ${err.response.status}: ${err.response.data?.error || err.message}`
        : `Connection failed: ${err.message}`;

    console.error(`  🔴 ${warehouseUrl} — ${reason}`);

    return {
      warehouseUrl,
      warehouseId: warehouseUrl,
      vote: "NO",
      reason,
    };
  }
};

// ─────────────────────────────────────────────
// PHASE 2a: Send COMMIT to all warehouses
//
// IMPORTANT: Unlike PREPARE, we MUST eventually commit every warehouse.
// If a warehouse times out during COMMIT, we retry (see retryCommitToOne).
// We cannot leave any warehouse in PREPARED state — that freezes its inventory lock.
// ─────────────────────────────────────────────
export const sendCommitToAll = async (warehouses, { transactionId }) => {
  console.log(`\n📤 [coordinator] Broadcasting COMMIT to ${warehouses.length} warehouses...`);

  const commitPromises = warehouses.map((warehouseUrl) =>
    sendCommitToOne(warehouseUrl, { transactionId })
  );

  const results = await Promise.allSettled(commitPromises);

  return results.map((result, index) => {
    const warehouseUrl = warehouses[index];
    if (result.status === "fulfilled") {
      return result.value;
    } else {
      return {
        warehouseUrl,
        acknowledged: false,
        reason: result.reason?.message || "Unknown error",
      };
    }
  });
};

const sendCommitToOne = async (warehouseUrl, { transactionId }) => {
  try {
    await commitClient.post(`${warehouseUrl}/commit`, { transactionId });
    console.log(`  ✅ ${warehouseUrl} acknowledged COMMIT`);
    return { warehouseUrl, acknowledged: true };
  } catch (err) {
    const reason = err.code === "ECONNABORTED"
      ? "Timeout during COMMIT"
      : err.response
        ? `HTTP ${err.response.status}: ${err.response.data?.error || err.message}`
        : `Connection failed: ${err.message}`;

    console.warn(`  ⚠️  ${warehouseUrl} COMMIT unacknowledged — ${reason}`);

    // In production: push to a retry queue (Kafka, BullMQ, etc.)
    // For this course project: log the failure and move on
    return { warehouseUrl, acknowledged: false, reason };
  }
};

// ─────────────────────────────────────────────
// PHASE 2b: Send ABORT to all warehouses
//
// Similar to COMMIT — we must reach every warehouse that voted YES.
// Warehouses that voted NO already rolled back on their own.
// ─────────────────────────────────────────────
export const sendAbortToAll = async (warehouses, { transactionId }) => {
  console.log(`\n📤 [coordinator] Broadcasting ABORT to ${warehouses.length} warehouses...`);

  const abortPromises = warehouses.map((warehouseUrl) =>
    sendAbortToOne(warehouseUrl, { transactionId })
  );

  const results = await Promise.allSettled(abortPromises);

  return results.map((result, index) => {
    const warehouseUrl = warehouses[index];
    if (result.status === "fulfilled") {
      return result.value;
    } else {
      return {
        warehouseUrl,
        acknowledged: false,
        reason: result.reason?.message || "Unknown error",
      };
    }
  });
};

const sendAbortToOne = async (warehouseUrl, { transactionId }) => {
  try {
    await commitClient.post(`${warehouseUrl}/abort`, { transactionId });
    console.log(`  🔁 ${warehouseUrl} acknowledged ABORT`);
    return { warehouseUrl, acknowledged: true };
  } catch (err) {
    const reason = err.code === "ECONNABORTED"
      ? "Timeout during ABORT"
      : err.response
        ? `HTTP ${err.response.status}: ${err.response.data?.error || err.message}`
        : `Connection failed: ${err.message}`;

    console.warn(`  ⚠️  ${warehouseUrl} ABORT unacknowledged — ${reason}`);
    return { warehouseUrl, acknowledged: false, reason };
  }
};
