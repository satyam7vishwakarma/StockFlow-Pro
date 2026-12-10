const express = require("express");

const {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
  getCategoryStats,
} = require("../controllers/categoryController");

const {
  protect,
  isAdmin,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All category routes require login
router.use(protect);

// Category statistics
router.get("/stats", getCategoryStats);

// Get all categories
router.get("/", getCategories);

// Get single category
router.get("/:id", getCategoryById);

// Admin only - Create category
router.post("/", isAdmin, createCategory);

// Admin only - Update category
router.put("/:id", isAdmin, updateCategory);

// Admin only - Delete category
router.delete("/:id", isAdmin, deleteCategory);

module.exports = router;