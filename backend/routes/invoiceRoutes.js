const express = require("express");

const {
  protect,
  isAdmin,
} = require("../middleware/authMiddleware");

const {
  createInvoice,
  getInvoices,
  getInvoiceById,
  getInvoiceStats,
  getBusinessInfo,
} = require("../controllers/invoiceController");

const {
  cancelInvoice,
  collectPayment,
  getPaymentHistory,
} = require("../controllers/invoiceActionController");

const router = express.Router();

/* =========================================
   AUTHENTICATION
========================================= */

router.use(protect);

/* =========================================
   BUSINESS INFORMATION
========================================= */

router.get(
  "/business",
  getBusinessInfo
);

/* =========================================
   BILLING STATISTICS
========================================= */

router.get(
  "/stats",
  isAdmin,
  getInvoiceStats
);

/* =========================================
   INVOICE MANAGEMENT
========================================= */

router.get(
  "/",
  getInvoices
);

router.post(
  "/",
  createInvoice
);

/* =========================================
   INVOICE CANCELLATION
========================================= */

router.patch(
  "/:id/cancel",
  isAdmin,
  cancelInvoice
);

/* =========================================
   PAYMENT COLLECTION
========================================= */

router.post(
  "/:id/payments",
  isAdmin,
  collectPayment
);

/* =========================================
   PAYMENT HISTORY
========================================= */

router.get(
  "/:id/payments",
  isAdmin,
  getPaymentHistory
);

/* =========================================
   INVOICE DETAILS
========================================= */

router.get(
  "/:id",
  getInvoiceById
);

module.exports = router;