const express = require("express");

const {
  createCustomer,
  getCustomers,
  getActiveCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
  restoreCustomer,
  getCustomerStats,
} = require("../controllers/customerController");

const {
  protect,
  isAdmin,
} = require("../middleware/authMiddleware");

const customerPermission = require(
  "../middleware/customerPermission"
);

const router = express.Router();

/* =========================================
   AUTHENTICATION
========================================= */

router.use(protect);

/* =========================================
   CUSTOMER READ ROUTES
========================================= */

router.get("/active", getActiveCustomers);

router.get("/stats", isAdmin, getCustomerStats);

router.get("/", getCustomers);

router.get("/:id", getCustomerById);

/* =========================================
   CREATE & UPDATE CUSTOMER
========================================= */

router.post(
  "/",
  customerPermission,
  createCustomer
);

router.put(
  "/:id",
  customerPermission,
  updateCustomer
);

/* =========================================
   ADMIN ONLY ROUTES
========================================= */

router.delete(
  "/:id",
  isAdmin,
  deleteCustomer
);

router.patch(
  "/:id/restore",
  isAdmin,
  restoreCustomer
);

module.exports = router;