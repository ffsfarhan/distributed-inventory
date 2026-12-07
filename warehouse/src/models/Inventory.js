// src/models/Inventory.js
//
// PURPOSE: Represents a product's stock in THIS warehouse.
//
// ─────────────────────────────────────────────────────────────
// KEY DISTRIBUTED SYSTEMS CONCEPT — INVENTORY LOCKING:
//
// The core challenge in distributed transactions is this:
// What if two transactions both want to reserve the last 10 units?
//
// Without locking:
//   Transaction A reads: quantity=10, thinks "I can proceed"
//   Transaction B reads: quantity=10, thinks "I can proceed"
//   Both vote YES. Coordinator tells both to COMMIT.
//   Both deduct 10. Final quantity = -10. 💥 Race condition!
//
// With locking (what we implement here):
//   Transaction A calls PREPARE → lockedQuantity += 10
//   Transaction B calls PREPARE → available = quantity - lockedQuantity = 0
//   Transaction B votes NO → coordinator ABORTs everyone
//   Transaction A either COMMITs (quantity -= 10, lock released)
//   or ABORTs (lock released, quantity unchanged)
//
// The `lockedQuantity` field is our distributed lock mechanism.
// availableQuantity = quantity - lockedQuantity
// ─────────────────────────────────────────────────────────────

import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: [true, "productId is required"],
      unique: true,   // Each product appears once per warehouse
      trim: true,
      index: true,
    },

    productName: {
      type: String,
      required: [true, "productName is required"],
      trim: true,
    },

    // quantity: The ACTUAL stock on hand (committed stock)
    // This only changes on COMMIT — never during PREPARE
    quantity: {
      type: Number,
      required: [true, "quantity is required"],
      min: [0, "quantity cannot be negative"],
      default: 0,
    },

    // lockedQuantity: Units reserved by in-progress transactions.
    // This is the "soft lock" that prevents overselling during 2PC.
    // It increases on PREPARE and decreases on COMMIT or ABORT.
    lockedQuantity: {
      type: Number,
      default: 0,
      min: [0, "lockedQuantity cannot be negative"],
    },

    // Convenience virtual — not stored in DB, computed on the fly
    // availableQuantity = quantity - lockedQuantity
    // This is what PREPARE checks: "can I actually give this?"
  },
  {
    timestamps: true,

    // toJSON: { virtuals: true } makes virtual fields appear
    // when you call .toJSON() or res.json(doc)
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual field: computed available stock
// Not stored in MongoDB — calculated each time the document is accessed
inventorySchema.virtual("availableQuantity").get(function () {
  return this.quantity - this.lockedQuantity;
});

export default mongoose.model("Inventory", inventorySchema);
