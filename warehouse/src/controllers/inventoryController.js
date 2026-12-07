// src/controllers/inventoryController.js
//
// PURPOSE: Read inventory state and seed initial data.
//
// SEED ENDPOINT WHY:
// In a real system, inventory is populated by warehouse staff.
// For our demo and course presentation, we need a quick way to
// reset and populate each warehouse with sample data.
// Never expose a seed endpoint in production!

import Inventory from "../models/Inventory.js";

const WAREHOUSE_ID = process.env.WAREHOUSE_ID || "warehouse-unknown";

// ─────────────────────────────────────────────
// GET /inventory
// Returns all products in this warehouse
// ─────────────────────────────────────────────
export const getInventory = async (req, res) => {
  try {
    const items = await Inventory.find().lean({ virtuals: true });

    return res.status(200).json({
      success: true,
      warehouseId: WAREHOUSE_ID,
      count: items.length,
      inventory: items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        lockedQuantity: item.lockedQuantity,
        availableQuantity: item.quantity - item.lockedQuantity,
      })),
    });
  } catch (err) {
    console.error(`❌ [${WAREHOUSE_ID}] getInventory error:`, err.message);
    return res.status(500).json({
      success: false,
      error: "Failed to fetch inventory",
    });
  }
};

// ─────────────────────────────────────────────
// POST /inventory/seed
// Wipes and re-seeds this warehouse's inventory
// USE ONLY FOR DEMOS — not for production
// ─────────────────────────────────────────────
export const seedInventory = async (req, res) => {
  try {
    // Delete existing inventory and any pending transactions
    await Inventory.deleteMany({});

    // Sample products — realistic warehouse inventory
    // Each warehouse starts with the same products but you can vary quantities
    const seedData = [
      { productId: "PROD-001", productName: "Wireless Headphones",   quantity: 100, lockedQuantity: 0 },
      { productId: "PROD-002", productName: "Mechanical Keyboard",   quantity: 75,  lockedQuantity: 0 },
      { productId: "PROD-003", productName: "USB-C Hub",             quantity: 200, lockedQuantity: 0 },
      { productId: "PROD-004", productName: "Webcam HD",             quantity: 50,  lockedQuantity: 0 },
      { productId: "PROD-005", productName: "Laptop Stand",          quantity: 150, lockedQuantity: 0 },
      { productId: "PROD-006", productName: "Desk Lamp LED",         quantity: 80,  lockedQuantity: 0 },
      { productId: "PROD-007", productName: "Mouse Pad XL",          quantity: 300, lockedQuantity: 0 },
      { productId: "PROD-008", productName: "Monitor Arm",           quantity: 40,  lockedQuantity: 0 },
    ];

    const inserted = await Inventory.insertMany(seedData);

    console.log(`🌱 [${WAREHOUSE_ID}] Seeded ${inserted.length} products`);

    return res.status(201).json({
      success: true,
      warehouseId: WAREHOUSE_ID,
      message: `Seeded ${inserted.length} products`,
      inventory: seedData,
    });
  } catch (err) {
    console.error(`❌ [${WAREHOUSE_ID}] seedInventory error:`, err.message);
    return res.status(500).json({
      success: false,
      error: "Failed to seed inventory",
    });
  }
};
