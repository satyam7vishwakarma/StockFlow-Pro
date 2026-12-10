const express = require("express");

const {
  createStockMovement,
  getInventoryProducts,
  getStockMovements,
  getStockMovementById,
  getLowStockProducts,
  getInventoryStats,
} = require("../controllers/inventoryController");

const {
  protect,
  isAdmin,
} = require("../middleware/authMiddleware");

const router = express.Router();

/* =========================================
   AUTHENTICATION
========================================= */

router.use(protect);

/* =========================================
   ADMIN & STAFF ROUTES
========================================= */

// Get inventory products
router.get(
  "/products",
  getInventoryProducts
);

// Get low stock and out-of-stock products
router.get(
  "/low-stock",
  getLowStockProducts
);

/* =========================================
   ADMIN ONLY ROUTES
========================================= */

// Get inventory statistics
router.get(
  "/stats",
  isAdmin,
  getInventoryStats
);

// Get stock movement history
router.get(
  "/movements",
  isAdmin,
  getStockMovements
);

// Get single stock movement
router.get(
  "/movements/:id",
  isAdmin,
  getStockMovementById
);

// Create stock movement
router.post(
  "/movements",
  isAdmin,
  createStockMovement
);

/* =========================================
   EXPORT ROUTER
========================================= */

module.exports = router;