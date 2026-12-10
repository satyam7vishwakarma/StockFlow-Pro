const express = require("express");

const {
  protect,
  isAdmin,
} = require("../middleware/authMiddleware");

const {
  getSalesReport,
} = require("../controllers/reportController");

const router = express.Router();

router.use(protect);

router.use(isAdmin);

router.get("/sales", getSalesReport);

module.exports = router;