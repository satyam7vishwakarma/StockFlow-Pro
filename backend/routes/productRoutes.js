const express = require("express");

const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductStats,
} = require("../controllers/productController");

const {
  protect,
  isAdmin,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All product routes require login
router.use(protect);

// Product statistics
router.get("/stats", getProductStats);

// Get all products
router.get("/", getProducts);

// Get single product
router.get("/:id", getProductById);

// Admin only - Create product
router.post("/", isAdmin, createProduct);

// Admin only - Update product
router.put("/:id", isAdmin, updateProduct);

// Admin only - Delete product
router.delete("/:id", isAdmin, deleteProduct);

module.exports = router;