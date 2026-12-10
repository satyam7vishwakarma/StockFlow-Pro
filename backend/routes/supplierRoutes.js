const express = require("express");

const {
  createSupplier,
  getSuppliers,
  getActiveSuppliers,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
  restoreSupplier,
  getSupplierStats,
} = require("../controllers/supplierController");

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

// Active suppliers for product dropdown
router.get("/active", getActiveSuppliers);

/* =========================================
   ADMIN ONLY ROUTES
========================================= */

// Supplier statistics
router.get("/stats", isAdmin, getSupplierStats);

// Get all suppliers
router.get("/", isAdmin, getSuppliers);

// Get single supplier
router.get("/:id", isAdmin, getSupplierById);

// Create supplier
router.post("/", isAdmin, createSupplier);

// Update supplier
router.put("/:id", isAdmin, updateSupplier);

// Deactivate supplier
router.delete("/:id", isAdmin, deleteSupplier);

// Restore supplier
router.patch("/:id/restore", isAdmin, restoreSupplier);

module.exports = router;