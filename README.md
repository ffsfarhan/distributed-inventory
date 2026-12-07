# Distributed Inventory Management System
### Two-Phase Commit (2PC) Protocol Implementation

> A distributed systems course project demonstrating atomic commit, concurrency control, fault tolerance, and distributed logging across multiple independent microservices.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Two-Phase Commit Protocol](#two-phase-commit-protocol)
- [Project Structure](#project-structure)
- [Services](#services)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Demo Scenarios](#demo-scenarios)
- [Distributed Systems Concepts](#distributed-systems-concepts)
- [Known Limitations](#known-limitations)

---

## Overview

This project implements a **Distributed Inventory Management System** where purchase transactions are executed atomically across multiple geographically independent warehouse nodes using the **Two-Phase Commit (2PC)** protocol.

The core problem being solved:

> *"How do you update inventory across 3 independent databases so that either ALL of them succeed, or NONE of them do — even if a machine crashes mid-transaction?"*

### Key Features

- Full Two-Phase Commit protocol (Prepare + Commit/Abort)
- Distributed inventory locking using MongoDB atomic operations
- Race condition prevention via Compare-And-Swap
- Fault tolerance — node timeouts treated as NO votes
- Idempotent COMMIT and ABORT handlers
- Centralized distributed audit logging
- Real-time React dashboard with live polling
- Transaction timeline visualization with per-node vote breakdown

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      React Frontend                         │
│          Dashboard · Transaction Form · Log Viewer          │
│                     localhost:3000                          │
└──────────────────────────┬──────────────────────────────────┘
                           │ POST /transaction/purchase
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   Coordinator Service                       │
│                      localhost:3001                         │
│  • Generates transaction ID (UUID v4)                       │
│  • Orchestrates Phase 1 (Prepare) and Phase 2 (Commit/Abort)│
│  • Persists transaction state to MongoDB                    │
│  • Makes the final COMMIT or ABORT decision                 │
└──────────┬──────────────────┬──────────────────┬───────────┘
           │                  │                  │
      PREPARE            PREPARE            PREPARE
      COMMIT/ABORT       COMMIT/ABORT       COMMIT/ABORT
           │                  │                  │
           ▼                  ▼                  ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│  Warehouse A    │ │  Warehouse B    │ │  Warehouse C    │
│  localhost:5001 │ │  localhost:5002 │ │  localhost:5003 │
│  MongoDB: wh_a  │ │  MongoDB: wh_b  │ │  MongoDB: wh_c  │
│                 │ │                 │ │                 │
│  • Lock stock   │ │  • Lock stock   │ │  • Lock stock   │
│  • Vote YES/NO  │ │  • Vote YES/NO  │ │  • Vote YES/NO  │
│  • Commit/Abort │ │  • Commit/Abort │ │  • Commit/Abort │
└─────────────────┘ └─────────────────┘ └─────────────────┘
           │                  │                  │
           └──────────────────┴──────────────────┘
                              │ all 2PC events
                              ▼
               ┌──────────────────────────┐
               │      Logger Service      │
               │      localhost:4000      │
               │  • Centralized audit log │
               │  • Full transaction trail│
               └──────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Material UI (MUI v5) |
| Backend | Node.js, Express.js (ES Modules) |
| Database | MongoDB + Mongoose |
| HTTP Client | Axios |
| ID Generation | UUID v4 |
| Dev Tools | Nodemon |

---

## Two-Phase Commit Protocol

### Phase 1 — PREPARE

The coordinator sends a `PREPARE` request to all warehouse nodes simultaneously.

Each warehouse independently:
1. Checks if it has enough available stock (`quantity - lockedQuantity >= requested`)
2. If yes — atomically locks the inventory and votes **YES**
3. If no — votes **NO** (insufficient stock, product not found, or internal error)

```
Coordinator ──PREPARE──> Warehouse A  →  YES
            ──PREPARE──> Warehouse B  →  YES
            ──PREPARE──> Warehouse C  →  NO (insufficient stock)

Decision: ABORT (unanimous YES required)
```

### Phase 2 — COMMIT or ABORT

**If all voted YES:**
```
Coordinator ──COMMIT──> Warehouse A  (deduct stock, release lock)
            ──COMMIT──> Warehouse B  (deduct stock, release lock)
            ──COMMIT──> Warehouse C  (deduct stock, release lock)
```

**If any voted NO (or timed out):**
```
Coordinator ──ABORT──> Warehouse A  (release lock only, stock unchanged)
            ──ABORT──> Warehouse B  (release lock only, stock unchanged)
            ──ABORT──> Warehouse C  (already rolled back on NO vote)
```

### Transaction State Machine

```
[START] → PREPARING ──── all YES ───→ COMMITTING → COMMITTED
                    └─── any NO  ───→ ABORTING   → ABORTED
                    └─── timeout ───→ ABORTING   → ABORTED
```

---

## Project Structure

```
distributed-inventory/
│
├── start-all.bat              # Start all services (Windows)
├── seed-all.bat               # Seed inventory on all warehouses
├── stop-all.bat               # Stop all services
│
├── coordinator/               # 2PC Coordinator Service (port 3001)
│   ├── package.json
│   └── src/
│       ├── index.js
│       ├── app.js
│       ├── config/
│       │   ├── db.js          # MongoDB connection
│       │   └── axiosConfig.js # Pre-configured axios instances
│       ├── models/
│       │   └── Transaction.js # Transaction state machine model
│       ├── controllers/
│       │   └── transactionController.js
│       ├── routes/
│       │   └── transactionRoutes.js
│       ├── services/
│       │   ├── twoPhaseCommitService.js  # Core 2PC orchestration
│       │   ├── warehouseClient.js        # HTTP calls to warehouses
│       │   └── loggerClient.js           # Audit logging
│       └── middleware/
│           └── errorHandler.js
│
├── warehouse/                 # 2PC Participant Service (ports 5001-5003)
│   ├── package.json           # Same codebase, different .env per instance
│   └── src/
│       ├── index.js
│       ├── app.js
│       ├── config/
│       │   └── db.js
│       ├── models/
│       │   ├── Inventory.js          # Stock with locking fields
│       │   └── PendingTransaction.js # Per-warehouse transaction log
│       ├── controllers/
│       │   ├── twoPhaseCommitController.js
│       │   └── inventoryController.js
│       ├── routes/
│       │   ├── twoPhaseCommitRoutes.js
│       │   └── inventoryRoutes.js
│       ├── services/
│       │   ├── twoPhaseCommitService.js  # Locking + vote logic
│       │   └── loggerClient.js
│       └── middleware/
│           └── errorHandler.js
│
├── logger/                    # Centralized Logging Service (port 4000)
│   ├── package.json
│   └── src/
│       ├── index.js
│       ├── app.js
│       ├── config/
│       │   └── db.js
│       ├── models/
│       │   └── Log.js         # Structured log schema with eventType enum
│       ├── controllers/
│       │   └── logController.js
│       ├── routes/
│       │   └── logRoutes.js
│       └── middleware/
│           └── errorHandler.js
│
└── frontend/
    └── dsfrontend/            # React Dashboard (port 3000)
        ├── package.json
        ├── vite.config.js
        ├── index.html
        └── src/
            ├── main.jsx
            ├── App.jsx
            ├── api/
            │   └── client.js          # All axios calls (coordinator + logger)
            ├── hooks/
            │   └── usePolling.js      # Auto-refresh hook
            ├── theme/
            │   └── theme.js           # MUI dark theme
            ├── pages/
            │   └── Dashboard.jsx      # Main page layout
            └── components/
                ├── Header.jsx
                ├── StatsBar.jsx
                ├── PurchaseTransactionForm.jsx
                ├── WarehouseHealthPanel.jsx
                ├── TransactionTable.jsx
                ├── TransactionTimeline.jsx
                ├── LogViewer.jsx
                ├── StatusBadge.jsx
                └── LoadingSpinner.jsx
```

---

## Services

### Coordinator Service — Port 3001

The brain of the system. Orchestrates the full 2PC protocol. Never touches inventory directly.

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Service health + registered warehouses |
| `/transaction/purchase` | POST | Trigger a new 2PC transaction |
| `/transactions` | GET | List all transactions (filter by `?state=`) |
| `/transactions/:id` | GET | Full detail for one transaction |

### Warehouse Service — Ports 5001, 5002, 5003

Same codebase, deployed 3 times with different environment variables. Each has its own isolated MongoDB database.

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Service health |
| `/prepare` | POST | Phase 1 — lock stock, vote YES or NO |
| `/commit` | POST | Phase 2 — deduct stock, release lock |
| `/abort` | POST | Phase 2 — release lock, stock unchanged |
| `/inventory` | GET | View all products and stock levels |
| `/inventory/seed` | POST | Reset and populate demo inventory |

### Logger Service — Port 4000

Centralized audit trail for all 2PC events across all services.

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Service health |
| `/api/log` | POST | Create a new log entry |
| `/api/logs` | GET | Fetch logs (filter by `?transactionId=`, `?eventType=`, `?status=`) |
| `/api/logs/transaction/:id` | GET | Full chronological timeline for one transaction |

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB running locally on port 27017
- Windows (for `.bat` scripts) — or adapt commands for Mac/Linux

### Installation

```cmd
:: Clone the repository
git clone https://github.com/YOUR_USERNAME/distributed-inventory.git
cd distributed-inventory

:: Install dependencies for all services
cd logger && npm install && cd ..
cd warehouse && npm install && cd ..
cd coordinator && npm install && cd ..
cd frontend\dsfrontend && npm install && cd ..\..
```

### Environment Setup

Each service reads from a `.env` file. Copy the examples:

```cmd
copy coordinator\.env.example coordinator\.env
copy warehouse\.env.example  warehouse\.env
copy logger\.env.example     logger\.env
```

### Running the System

**Option 1 — One script (recommended):**
```cmd
start-all.bat
```
Opens all 6 terminals automatically and launches the browser.

**Option 2 — Manual (6 separate terminals):**

```cmd
:: Terminal 1 - Logger
cd logger && npm run dev

:: Terminal 2 - Warehouse A
cd warehouse
set PORT=5001&& set WAREHOUSE_ID=warehouse-a&& set MONGO_URI=mongodb://localhost:27017/warehouse_a&& set LOGGER_URL=http://localhost:4000&& npm run dev

:: Terminal 3 - Warehouse B
cd warehouse
set PORT=5002&& set WAREHOUSE_ID=warehouse-b&& set MONGO_URI=mongodb://localhost:27017/warehouse_b&& set LOGGER_URL=http://localhost:4000&& npm run dev

:: Terminal 4 - Warehouse C
cd warehouse
set PORT=5003&& set WAREHOUSE_ID=warehouse-c&& set MONGO_URI=mongodb://localhost:27017/warehouse_c&& set LOGGER_URL=http://localhost:4000&& npm run dev

:: Terminal 5 - Coordinator
cd coordinator && npm run dev

:: Terminal 6 - Frontend
cd frontend\dsfrontend && npm run dev
```

### Seed Inventory

After all services are running, populate each warehouse with demo products:

```cmd
seed-all.bat
```

Or manually:
```cmd
curl -X POST http://localhost:5001/inventory/seed
curl -X POST http://localhost:5002/inventory/seed
curl -X POST http://localhost:5003/inventory/seed
```

### Open Dashboard

```
http://localhost:3000
```

---

## API Reference

### Trigger a Purchase Transaction

```cmd
curl -X POST http://localhost:3001/transaction/purchase ^
  -H "Content-Type: application/json" ^
  -d "{\"productId\":\"PROD-001\",\"quantity\":5}"
```

**Response (COMMIT):**
```json
{
  "success": true,
  "decision": "COMMIT",
  "transactionId": "d6d253e5-0dd1-4a3a-9594-9cb924530bfd",
  "productId": "PROD-001",
  "quantity": 5,
  "participants": [
    { "warehouseId": "warehouse-a", "vote": "YES", "acknowledged": true },
    { "warehouseId": "warehouse-b", "vote": "YES", "acknowledged": true },
    { "warehouseId": "warehouse-c", "vote": "YES", "acknowledged": true }
  ]
}
```

**Response (ABORT):**
```json
{
  "success": false,
  "decision": "ABORT",
  "transactionId": "b42ff520-8310-48c1-89f4-0e2ac17b9fdc",
  "abortReason": "warehouse-b: Insufficient stock — available: 2, requested: 5",
  "participants": [
    { "warehouseId": "warehouse-a", "vote": "YES" },
    { "warehouseId": "warehouse-b", "vote": "NO",  "reason": "Insufficient stock" },
    { "warehouseId": "warehouse-c", "vote": "YES" }
  ]
}
```

### Check Inventory

```cmd
curl http://localhost:5001/inventory
```

### Fetch Transaction History

```cmd
:: All transactions
curl http://localhost:3001/transactions

:: Only committed
curl http://localhost:3001/transactions?state=COMMITTED

:: Only aborted
curl http://localhost:3001/transactions?state=ABORTED
```

### Fetch Audit Logs

```cmd
:: All logs
curl http://localhost:4000/api/logs

:: Full timeline for one transaction
curl http://localhost:4000/api/logs/transaction/TRANSACTION-ID-HERE
```

---

## Demo Scenarios

### Scenario 1 — Happy Path (COMMIT)

All warehouses have sufficient stock. Transaction commits atomically.

```cmd
curl -X POST http://localhost:3001/transaction/purchase ^
  -H "Content-Type: application/json" ^
  -d "{\"productId\":\"PROD-001\",\"quantity\":5}"
```

**Expected:** All 3 warehouses vote YES → COMMIT → inventory deducted on all nodes.

---

### Scenario 2 — Insufficient Stock (ABORT)

Request more units than any warehouse holds.

```cmd
curl -X POST http://localhost:3001/transaction/purchase ^
  -H "Content-Type: application/json" ^
  -d "{\"productId\":\"PROD-008\",\"quantity\":9999}"
```

**Expected:** All 3 warehouses vote NO → ABORT → inventory unchanged on all nodes.

---

### Scenario 3 — Partial Failure (Most Impressive Demo)

Set one warehouse to have less stock than requested using MongoDB Compass or mongosh:

```javascript
// In mongosh
use warehouse_b
db.inventories.updateOne(
  { productId: "PROD-001" },
  { $set: { quantity: 2 } }
)
```

Then request 5 units:

```cmd
curl -X POST http://localhost:3001/transaction/purchase ^
  -H "Content-Type: application/json" ^
  -d "{\"productId\":\"PROD-001\",\"quantity\":5}"
```

**Expected:**
```
warehouse-a → YES (has 100 units)
warehouse-b → NO  (only has 2 units)
warehouse-c → YES (has 100 units)
Decision    → ABORT (one NO is enough to abort everyone)
```

This demonstrates **atomicity** — even though 2 out of 3 warehouses could have committed, the 2PC rule requires unanimous YES. Nobody commits.

---

### Scenario 4 — Node Failure (Fault Tolerance)

Stop warehouse-b while the system is running:

```cmd
:: Press Ctrl+C in the Warehouse B terminal
```

Then submit any transaction. The coordinator waits 5 seconds for warehouse-b, times out, treats it as a NO vote, and aborts safely.

**Expected:** Transaction aborted. Warehouse-a and warehouse-c are completely unaffected.

---

## Distributed Systems Concepts

### Atomic Commit
Every transaction either applies to ALL warehouse nodes or to NONE. There is no partial state where some warehouses committed and others didn't.

**Implementation:** The coordinator writes its decision (`COMMITTING`/`ABORTING`) to MongoDB before broadcasting. The decision is irreversible once written.

### Concurrency Control — Distributed Locking
The `lockedQuantity` field prevents two concurrent transactions from both reserving stock that only exists for one.

```javascript
// Atomic Compare-And-Swap in MongoDB
Inventory.findOneAndUpdate(
  {
    productId,
    $expr: { $gte: [{ $subtract: ["$quantity", "$lockedQuantity"] }, quantity] }
  },
  { $inc: { lockedQuantity: quantity } }
)
```

MongoDB executes the condition check and the update atomically — no two requests can both pass the check for the same stock.

### Fault Tolerance
- Warehouse timeout → treated as NO vote → safe ABORT
- Logger service failure → warning logged, transaction continues (observability ≠ correctness)
- Idempotent handlers → duplicate COMMIT/ABORT requests handled safely

### Write-Ahead Logging (WAL)
Both the coordinator and each warehouse write their intent to MongoDB BEFORE acting. On crash recovery, the system can resume or rollback based on the persisted state.

### Distributed Audit Trail
Every 2PC event (PREPARE_SENT, VOTE_YES, VOTE_NO, COMMIT_SENT, etc.) is sent to the centralized Logger Service with a shared `transactionId`, enabling complete cross-service transaction tracing.

---

## Known Limitations

### The Coordinator Failure Problem (Blocking Problem of 2PC)

This is a fundamental limitation of Two-Phase Commit:

```
1. Coordinator decides COMMIT, saves to DB
2. Coordinator crashes before sending COMMIT to warehouses
3. Warehouses are stuck in PREPARED state — locks held indefinitely
4. They cannot decide on their own — they need the coordinator
```

Warehouses cannot distinguish between:
- "Coordinator is slow" → wait
- "Coordinator crashed" → should we abort?

Without the coordinator, they block forever. This is why 2PC is called a **blocking protocol**.

**Solutions in production systems:**
- **Three-Phase Commit (3PC)** — adds a pre-commit phase to eliminate the blocking window
- **Paxos / Raft consensus** — used by systems like Google Spanner, CockroachDB
- **Saga Pattern** — compensating transactions instead of locking

This project intentionally implements 2PC in its classic form to demonstrate both its power and its limitations.

---

## Course Topics Covered

| Topic | Where Implemented |
|---|---|
| Distributed Transactions | `coordinator/src/services/twoPhaseCommitService.js` |
| Atomic Commit | Transaction state machine in `coordinator/src/models/Transaction.js` |
| Concurrency Control | `warehouse/src/services/twoPhaseCommitService.js` — atomic lock |
| Race Condition Prevention | MongoDB `findOneAndUpdate` with `$expr` condition |
| Fault Tolerance | Timeout handling in `coordinator/src/services/warehouseClient.js` |
| Distributed Logging | Entire `logger/` service + `loggerClient.js` in each service |
| Write-Ahead Logging | State persisted before broadcast in both coordinator and warehouses |
| Idempotency | Duplicate PREPARE/COMMIT/ABORT handled in warehouse service |
| Microservices | 5 independent services, each with own database |
| REST APIs | All inter-service communication over HTTP |

---

## Author

**Farhan**
6th Semester — Distributed Systems
