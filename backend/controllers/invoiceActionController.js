const mongoose = require("mongoose");

const Invoice = require("../models/Invoice");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const Payment = require("../models/Payment");
const StockMovement = require("../models/StockMovement");

const {
  roundMoney,
} = require("../utils/gstCalculator");

/* =========================================
   HELPERS
========================================= */

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const requireAdmin = (req) => {
  if (req.user?.role !== "admin") {
    throw createError(
      403,
      "Admin access required"
    );
  }
};

const roundStock = (value) =>
  Math.round(value * 1000) / 1000;

const validMoney = (value) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0;

const cleanString = (value, maxLength) => {
  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value !== "string") {
    throw createError(
      400,
      "Invalid text value"
    );
  }

  const result = value.trim();

  if (result.length > maxLength) {
    throw createError(
      400,
      "Text is too long"
    );
  }

  return result;
};

const validateInvoiceId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(
      400,
      "Invalid invoice ID"
    );
  }
};

const handleError = (res, error) => {
  console.error(
    "Invoice action error:",
    error.message
  );

  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message:
        "Duplicate payment request. Check payment history before retrying.",
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (
    error.code === 20 ||
    error.codeName === "IllegalOperation"
  ) {
    return res.status(503).json({
      success: false,
      message:
        "Database transactions are unavailable",
    });
  }

  return res.status(500).json({
    success: false,
    message:
      "Invoice operation failed. Verify invoice status before retrying.",
  });
};

/* =========================================
   CANCEL INVOICE
========================================= */

const cancelInvoice = async (req, res) => {
  let session;

  try {
    requireAdmin(req);

    validateInvoiceId(req.params.id);

    const reason = cleanString(
      req.body.reason,
      500
    );

    if (reason.length < 5) {
      throw createError(
        400,
        "Cancellation reason must contain at least 5 characters"
      );
    }

    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      const invoice = await Invoice.findById(
        req.params.id
      )
        .select(
          "+totalCost +totalProfit +items.purchasePrice"
        )
        .session(session);

      if (!invoice) {
        throw createError(
          404,
          "Invoice not found"
        );
      }

      if (invoice.status === "CANCELLED") {
        throw createError(
          409,
          "Invoice is already cancelled"
        );
      }

      if (invoice.status !== "COMPLETED") {
        throw createError(
          409,
          "Invoice cannot be cancelled"
        );
      }

      if (
        !validMoney(invoice.paidAmount) ||
        !validMoney(invoice.dueAmount)
      ) {
        throw createError(
          409,
          "Invalid invoice payment balance"
        );
      }

      if (invoice.paidAmount > 0) {
        throw createError(
          409,
          "Paid or partially paid invoices require a refund workflow before cancellation"
        );
      }

      /* =====================================
         RESTORE PRODUCT STOCK
      ===================================== */

      for (const item of invoice.items) {
        const product = await Product.findById(
          item.product
        ).session(session);

        if (!product) {
          throw createError(
            409,
            `Product ${item.productName} no longer exists`
          );
        }

        if (!product.isActive) {
          throw createError(
            409,
            `Product ${item.productName} must be reactivated before cancellation`
          );
        }

        if (
          product.unit !== item.unit ||
          product.sku !== item.sku
        ) {
          throw createError(
            409,
            `Product information has changed for ${item.productName}`
          );
        }

        if (
          !validMoney(product.stock) ||
          !Number.isFinite(item.quantity) ||
          item.quantity <= 0
        ) {
          throw createError(
            409,
            "Invalid stock information"
          );
        }

        const previousStock = product.stock;

        const newStock = roundStock(
          previousStock + item.quantity
        );

        if (
          !Number.isFinite(newStock) ||
          newStock > 1000000000
        ) {
          throw createError(
            409,
            "Stock limit exceeded"
          );
        }

        if (
          ["pcs", "box", "pack"].includes(
            product.unit
          ) &&
          !Number.isInteger(newStock)
        ) {
          throw createError(
            409,
            "Invalid whole-number stock quantity"
          );
        }

        product.stock = newStock;

        await product.save({ session });

        const movement = new StockMovement({
          product: product._id,

          productName: product.name,

          sku: product.sku,

          movementType: "STOCK_IN",

          reason: "CUSTOMER_RETURN",

          quantity: item.quantity,

          previousStock,

          newStock,

          unit: item.unit,

          purchasePrice: item.purchasePrice,

          sellingPrice: item.sellingPrice,

          referenceNumber:
            invoice.invoiceNumber,

          notes:
            `Stock restored after cancellation of ${invoice.invoiceNumber}`,

          performedBy: req.user._id,
        });

        await movement.save({ session });
      }

      /* =====================================
         REVERSE CUSTOMER BALANCE
      ===================================== */

      if (invoice.customer) {
        const customer = await Customer.findById(
          invoice.customer
        ).session(session);

        if (!customer) {
          throw createError(
            409,
            "Invoice customer no longer exists"
          );
        }

        if (
          !validMoney(customer.totalPurchases) ||
          !validMoney(customer.outstandingBalance) ||
          !Number.isInteger(customer.totalOrders) ||
          customer.totalOrders < 1
        ) {
          throw createError(
            409,
            "Invalid customer account balance"
          );
        }

        const newPurchases = roundMoney(
          customer.totalPurchases -
          invoice.grandTotal
        );

        const newOutstanding = roundMoney(
          customer.outstandingBalance -
          invoice.dueAmount
        );

        if (
          newPurchases < 0 ||
          newOutstanding < 0
        ) {
          throw createError(
            409,
            "Customer account balance mismatch"
          );
        }

        customer.totalPurchases =
          newPurchases;

        customer.totalOrders -= 1;

        customer.outstandingBalance =
          newOutstanding;

        const latestInvoice =
          await Invoice.findOne({
            customer: customer._id,

            status: "COMPLETED",

            _id: {
              $ne: invoice._id,
            },
          })
            .select("invoiceDate")
            .sort({
              invoiceDate: -1,
              _id: -1,
            })
            .session(session);

        customer.lastPurchaseDate =
          latestInvoice?.invoiceDate || null;

        await customer.save({ session });
      } else if (invoice.dueAmount > 0) {
        throw createError(
          409,
          "Credit invoice customer is missing"
        );
      }

      /* =====================================
         MARK INVOICE CANCELLED
      ===================================== */

      invoice.status = "CANCELLED";

      invoice.cancellationReason = reason;

      invoice.cancelledAt = new Date();

      invoice.cancelledBy = req.user._id;

      await invoice.save({ session });

      result = invoice.toObject();
    });

    return res.json({
      success: true,
      message:
        "Invoice cancelled and stock restored successfully",
      invoice: result,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

/* =========================================
   COLLECT OUTSTANDING PAYMENT
========================================= */

const collectPayment = async (req, res) => {
  let session;

  try {
    requireAdmin(req);

    validateInvoiceId(req.params.id);

    const {
      amount,
      paymentMethod,
      paymentReference,
      requestId,
      notes,
    } = req.body;

    if (
      !validMoney(amount) ||
      amount <= 0 ||
      amount > 1000000000 ||
      Math.abs(amount - roundMoney(amount)) >
        0.0000001
    ) {
      throw createError(
        400,
        "Enter a valid payment amount with maximum 2 decimal places"
      );
    }

    const methods = [
      "CASH",
      "UPI",
      "CARD",
      "BANK_TRANSFER",
    ];

    if (!methods.includes(paymentMethod)) {
      throw createError(
        400,
        "Invalid payment method"
      );
    }

    const reference = cleanString(
      paymentReference,
      100
    );

    const paymentNotes = cleanString(
      notes,
      1000
    );

    const paymentRequestId = cleanString(
      requestId,
      100
    );

    if (!paymentRequestId) {
      throw createError(
        400,
        "Payment request ID is required"
      );
    }

    session = await mongoose.startSession();

    let result;
    let duplicate = false;

    await session.withTransaction(async () => {
      duplicate = false;

      const invoice = await Invoice.findById(
        req.params.id
      )
        .select(
          "+totalCost +totalProfit +items.purchasePrice"
        )
        .session(session);

      if (!invoice) {
        throw createError(
          404,
          "Invoice not found"
        );
      }

      /* Prevent duplicate payment submission */

      const existingPayment =
        await Payment.findOne({
          invoice: invoice._id,

          requestId: paymentRequestId,
        }).session(session);

      if (existingPayment) {
        if (
          existingPayment.amount !== amount ||
          existingPayment.paymentMethod !==
            paymentMethod ||
          existingPayment.paymentReference !==
            reference ||
          existingPayment.notes !== paymentNotes
        ) {
          throw createError(
            409,
            "Request ID was already used for a different payment"
          );
        }

        duplicate = true;

        result = {
          invoice: invoice.toObject(),

          payment: existingPayment.toObject(),
        };

        return;
      }

      if (invoice.status !== "COMPLETED") {
        throw createError(
          409,
          "Cancelled invoices cannot receive payments"
        );
      }

      if (
        !validMoney(invoice.dueAmount) ||
        !validMoney(invoice.paidAmount)
      ) {
        throw createError(
          409,
          "Invalid invoice balance"
        );
      }

      if (invoice.dueAmount <= 0) {
        throw createError(
          409,
          "Invoice is already fully paid"
        );
      }

      if (amount > invoice.dueAmount) {
        throw createError(
          400,
          "Payment exceeds outstanding amount"
        );
      }

      if (!invoice.customer) {
        throw createError(
          409,
          "Customer is required for payment collection"
        );
      }

      const customer = await Customer.findById(
        invoice.customer
      ).session(session);

      if (!customer) {
        throw createError(
          404,
          "Customer not found"
        );
      }

      if (
        !validMoney(customer.outstandingBalance)
      ) {
        throw createError(
          409,
          "Invalid customer outstanding balance"
        );
      }

      const previousDue = invoice.dueAmount;

      const newPaid = roundMoney(
        invoice.paidAmount + amount
      );

      const remainingDue = roundMoney(
        invoice.grandTotal - newPaid
      );

      const newOutstanding = roundMoney(
        customer.outstandingBalance - amount
      );

      if (
        remainingDue < 0 ||
        newOutstanding < 0 ||
        Math.abs(
          remainingDue -
          roundMoney(previousDue - amount)
        ) > 0.001
      ) {
        throw createError(
          409,
          "Outstanding balance mismatch"
        );
      }

      /* Update invoice */

      invoice.paidAmount = newPaid;

      invoice.dueAmount = remainingDue;

      invoice.paymentStatus =
        remainingDue === 0
          ? "PAID"
          : "PARTIAL";

      await invoice.save({ session });

      /* Update customer */

      customer.outstandingBalance =
        newOutstanding;

      await customer.save({ session });

      /* Save payment history */

      const payment = new Payment({
        invoice: invoice._id,

        invoiceNumber: invoice.invoiceNumber,

        customer: customer._id,

        amount,

        paymentMethod,

        paymentReference: reference,

        requestId: paymentRequestId,

        previousDue,

        remainingDue,

        notes: paymentNotes,

        receivedBy: req.user._id,
      });

      await payment.save({ session });

      result = {
        invoice: invoice.toObject(),

        payment: payment.toObject(),
      };
    });

    return res.status(duplicate ? 200 : 201).json({
      success: true,

      message: duplicate
        ? "Payment was already recorded"
        : "Payment recorded successfully",

      ...result,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

/* =========================================
   GET INVOICE PAYMENT HISTORY
========================================= */

const getPaymentHistory = async (req, res) => {
  try {
    requireAdmin(req);

    validateInvoiceId(req.params.id);

    const invoice = await Invoice.findById(
      req.params.id
    ).select(
      "invoiceNumber grandTotal paidAmount dueAmount paymentStatus status"
    );

    if (!invoice) {
      throw createError(
        404,
        "Invoice not found"
      );
    }

    const page = Math.min(
      100000,
      Math.max(
        1,
        parseInt(req.query.page, 10) || 1
      )
    );

    const limit = Math.min(
      100,
      Math.max(
        1,
        parseInt(req.query.limit, 10) || 20
      )
    );

    const filter = {
      invoice: invoice._id,
    };

    const [
      payments,
      total,
    ] = await Promise.all([
      Payment.find(filter)
        .populate(
          "receivedBy",
          "name role"
        )
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip((page - 1) * limit)
        .limit(limit),

      Payment.countDocuments(filter),
    ]);

    return res.json({
      success: true,

      invoice,

      payments,

      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   EXPORT CONTROLLERS
========================================= */

module.exports = {
  cancelInvoice,
  collectPayment,
  getPaymentHistory,
};