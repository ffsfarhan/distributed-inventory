// src/routes/inventoryRoutes.js

import { Router } from "express";
import {
  getInventory,
  seedInventory,
} from "../controllers/inventoryController.js";

const router = Router();

// View all stock levels in this warehouse
router.get("/", getInventory);

// Seed demo data — wipes and repopulates inventory
// Call this once on each warehouse before running a demo
router.post("/seed", seedInventory);

export default router;
