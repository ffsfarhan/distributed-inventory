// src/routes/twoPhaseCommitRoutes.js
//
// Maps the three 2PC participant endpoints to their controllers.
// These are the endpoints the COORDINATOR will call on each warehouse.

import { Router } from "express";
import {
  handlePrepare,
  handleCommit,
  handleAbort,
} from "../controllers/twoPhaseCommitController.js";

const router = Router();

// Phase 1 — Coordinator asks: "Can you prepare this transaction?"
router.post("/prepare", handlePrepare);

// Phase 2 — Coordinator says: "Everyone voted YES. Apply the change."
router.post("/commit", handleCommit);

// Phase 2 — Coordinator says: "Someone voted NO. Undo everything."
router.post("/abort", handleAbort);

export default router;
