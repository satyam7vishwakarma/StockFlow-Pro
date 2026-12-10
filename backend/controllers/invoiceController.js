const mongoose = require("mongoose");

const Invoice = require("../models/Invoice");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const StockMovement = require("../models/StockMovement");

const {
  generateInvoiceNumber,
} = require("../utils/invoiceNumber");

const {
  roundMoney,
  getTaxType,
  calculateItem,
  calculateInvoiceTotals,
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
    throw createError(403, "Admin access required");
  }
};

const roundStock = (value) =>
  Math.round(value * 1000) / 1000;

const validNumber = (value) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1000000000;

const validQuantity = (value) =>
  validNumber(value) &&
  value > 0 &&
  Math.abs(value - roundStock(value)) < 0.0000001;

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const cleanString = (value, maxLength = 2000) => {
  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value !== "string") {
    throw createError(400, "Invalid text value");
  }

  const result = value.trim();

  if (result.length > maxLength) {
    throw createError(400, "Text is too long");
  }

  return result;
};

const formatAddress = (address) => {
  if (!address) return "";

  return [
    address.street,
    address.city,
    address.state,
    address.pincode,
    address.country,
  ]
    .filter(Boolean)
    .join(", ");
};

/* =========================================
   SELLER CONFIGURATION
========================================= */

const getSeller = () => {
  const seller = {
    name: process.env.BUSINESS_NAME?.trim(),
    gstin: process.env.BUSINESS_GSTIN?.trim() || "",
    address: process.env.BUSINESS_ADDRESS?.trim() || "",
    state: process.env.BUSINESS_STATE?.trim(),
  };

  if (!seller.name || !seller.state) {
    throw createError(
      503,
      "Business name and state must be configured"
    );
  }

  return seller;
};

/* =========================================
   FINANCIAL DATA SECURITY
========================================= */

const sanitizeInvoice = (invoice, role) => {
  if (!invoice) return null;

  const data =
    typeof invoice.toObject === "function"
      ? invoice.toObject()
      : { ...invoice };

  if (role !== "admin") {
    delete data.totalCost;
    delete data.totalProfit;

    data.items = (data.items || []).map((item) => {
      const safeItem = { ...item };

      delete safeItem.purchasePrice;
      delete safeItem.cost;
      delete safeItem.profit;

      return safeItem;
    });
  }

  return data;
};

/* =========================================
   ERROR HANDLER
========================================= */

const handleError = (res, error) => {
  console.error("Invoice error:", error.message);

  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Invoice number conflict. Please retry.",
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
      message: "Database transactions are unavailable",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Invoice operation failed",
  });
};

/* =========================================
   CREATE INVOICE
========================================= */

const createInvoice = async (req, res) => {
  let session;

  try {
    const {
      customerId,
      items,
      paymentMethod,
      paidAmount,
      paymentReference,
      placeOfSupply,
      notes,
    } = req.body;

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 200
    ) {
      throw createError(
        400,
        "Invoice must contain 1 to 200 items"
      );
    }

    const methods = [
      "CASH",
      "UPI",
      "CARD",
      "BANK_TRANSFER",
      "CREDIT",
    ];

    if (!methods.includes(paymentMethod)) {
      throw createError(
        400,
        "Invalid payment method"
      );
    }

    if (
      customerId &&
      !mongoose.isValidObjectId(customerId)
    ) {
      throw createError(400, "Invalid customer ID");
    }

    if (
      paidAmount !== undefined &&
      !validNumber(paidAmount)
    ) {
      throw createError(400, "Invalid paid amount");
    }

    const reference = cleanString(
      paymentReference,
      100
    );

    const invoiceNotes = cleanString(notes, 2000);

    const seller = getSeller();

    const supplyState = cleanString(
      placeOfSupply,
      100
    );

    if (!supplyState) {
      throw createError(
        400,
        "Place of supply is required"
      );
    }

    const taxType = getTaxType(
      seller.state,
      supplyState
    );

    const productIds = new Set();

    /* Validate request items */

    for (const item of items) {
      if (
        !item ||
        !mongoose.isValidObjectId(item.productId)
      ) {
        throw createError(400, "Invalid product ID");
      }

      if (!validQuantity(item.quantity)) {
        throw createError(
          400,
          "Invalid product quantity"
        );
      }

      const id = String(item.productId).toLowerCase();

      if (productIds.has(id)) {
        throw createError(
          400,
          "Duplicate products are not allowed"
        );
      }

      productIds.add(id);

      const discount = item.discount ?? 0;

      if (!validNumber(discount)) {
        throw createError(400, "Invalid discount");
      }

      if (req.user.role !== "admin" && discount > 0) {
        throw createError(
          403,
          "Only admin can apply discounts"
        );
      }
    }

    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      let customer = null;

      if (customerId) {
        customer = await Customer.findOne({
          _id: customerId,
          isActive: true,
        }).session(session);

        if (!customer) {
          throw createError(
            404,
            "Active customer not found"
          );
        }
      }

      const invoiceDate = new Date();

      const invoiceNumber =
        await generateInvoiceNumber(
          session,
          invoiceDate
        );

      const invoiceItems = [];
      const calculatedItems = [];
      const stockUpdates = [];

      /* Calculate prices using database values */

      for (const item of items) {
        const product = await Product.findOne({
          _id: item.productId,
          isActive: true,
        }).session(session);

        if (!product) {
          throw createError(
            404,
            "Active product not found"
          );
        }

        const quantity = item.quantity;

        if (
          ["pcs", "box", "pack"].includes(
            product.unit
          ) &&
          !Number.isInteger(quantity)
        ) {
          throw createError(
            400,
            `${product.name} requires whole-number quantity`
          );
        }

        if (product.stock < quantity) {
          throw createError(
            409,
            `Insufficient stock for ${product.name}`
          );
        }

        let calculation;

        try {
          calculation = calculateItem({
            quantity,
            purchasePrice: product.purchasePrice,
            sellingPrice: product.sellingPrice,
            gstRate: product.gstRate,
            discount: item.discount ?? 0,
            taxType,
          });
        } catch (error) {
          throw createError(400, error.message);
        }

        calculatedItems.push(calculation);

        invoiceItems.push({
          product: product._id,
          productName: product.name,
          sku: product.sku,
          hsnCode: product.hsnCode || "",
          unit: product.unit,
          quantity,
          purchasePrice: product.purchasePrice,
          sellingPrice: product.sellingPrice,
          gstRate: product.gstRate,
          discount: calculation.discount,
          taxableAmount: calculation.taxableAmount,
          cgst: calculation.cgst,
          sgst: calculation.sgst,
          igst: calculation.igst,
          gstAmount: calculation.gstAmount,
          total: calculation.total,
        });

        stockUpdates.push({
          product,
          quantity,
        });
      }

      const totals =
        calculateInvoiceTotals(calculatedItems);

      if (
        !validNumber(totals.grandTotal) ||
        totals.grandTotal <= 0
      ) {
        throw createError(
          400,
          "Invalid invoice total"
        );
      }

      const paid = roundMoney(
        paidAmount ??
          (
            paymentMethod === "CREDIT"
              ? 0
              : totals.grandTotal
          )
      );

      if (paid > totals.grandTotal) {
        throw createError(
          400,
          "Paid amount exceeds invoice total"
        );
      }

      const due = roundMoney(
        totals.grandTotal - paid
      );

      if (
        paymentMethod !== "CREDIT" &&
        due !== 0
      ) {
        throw createError(
          400,
          "Non-credit invoices require full payment"
        );
      }

      if (due > 0) {
        requireAdmin(req);

        if (!customer) {
          throw createError(
            400,
            "Customer is required for credit billing"
          );
        }

        const newBalance = roundMoney(
          customer.outstandingBalance + due
        );

        if (newBalance > customer.creditLimit) {
          throw createError(
            409,
            "Customer credit limit exceeded"
          );
        }
      }

      const paymentStatus =
        due === 0
          ? "PAID"
          : paid > 0
            ? "PARTIAL"
            : "UNPAID";

      /* Save invoice */

      const invoice = new Invoice({
        invoiceNumber,
        invoiceDate,

        customer: customer?._id || null,
        customerName:
          customer?.name || "Walk-in Customer",

        customerPhone: customer?.phone || "",
        customerEmail: customer?.email || "",
        customerGSTIN: customer?.gstin || "",

        billingAddress: formatAddress(
          customer?.billingAddress
        ),

        shippingAddress: formatAddress(
          customer?.sameAsBilling
            ? customer.billingAddress
            : customer?.shippingAddress
        ),

        sellerName: seller.name,
        sellerGSTIN: seller.gstin,
        sellerAddress: seller.address,
        sellerState: seller.state,

        placeOfSupply: supplyState,
        taxType,

        items: invoiceItems,

        ...totals,

        paymentMethod,
        paymentStatus,

        paidAmount: paid,
        dueAmount: due,

        paymentReference: reference,

        status: "COMPLETED",

        notes: invoiceNotes,

        createdBy: req.user._id,
      });

      await invoice.save({ session });

      /* Deduct inventory and save stock history */

      for (const entry of stockUpdates) {
        const { product, quantity } = entry;

        const previousStock = product.stock;

        const newStock = roundStock(
          previousStock - quantity
        );

        if (newStock < 0) {
          throw createError(
            409,
            `Insufficient stock for ${product.name}`
          );
        }

        product.stock = newStock;

        await product.save({ session });

        const movement = new StockMovement({
          product: product._id,
          productName: product.name,
          sku: product.sku,

          movementType: "STOCK_OUT",
          reason: "SALE",

          quantity,
          previousStock,
          newStock,

          unit: product.unit,

          purchasePrice: product.purchasePrice,
          sellingPrice: product.sellingPrice,

          referenceNumber: invoiceNumber,

          notes: `Sale through ${invoiceNumber}`,

          performedBy: req.user._id,
        });

        await movement.save({ session });
      }

      /* Update customer purchase history */

      if (customer) {
        customer.totalPurchases = roundMoney(
          customer.totalPurchases +
            totals.grandTotal
        );

        customer.totalOrders += 1;

        customer.outstandingBalance = roundMoney(
          customer.outstandingBalance + due
        );

        customer.lastPurchaseDate = invoiceDate;

        await customer.save({ session });
      }

      result = sanitizeInvoice(
        invoice,
        req.user.role
      );
    });

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully",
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
   GET ALL INVOICES
========================================= */

const getInvoices = async (req, res) => {
  try {
    const {
      search,
      status,
      paymentStatus,
      customerId,
    } = req.query;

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
        parseInt(req.query.limit, 10) || 10
      )
    );

    const filter = {};

    /* Staff can view their own invoices */

    if (req.user.role !== "admin") {
      filter.createdBy = req.user._id;
    }

    if (
      typeof search === "string" &&
      search.trim()
    ) {
      const regex = new RegExp(
        escapeRegex(search.trim().slice(0, 100)),
        "i"
      );

      filter.$or = [
        { invoiceNumber: regex },
        { customerName: regex },
        { customerPhone: regex },
      ];
    }

    if (
      ["COMPLETED", "CANCELLED"].includes(status)
    ) {
      filter.status = status;
    }

    if (
      ["PAID", "PARTIAL", "UNPAID"].includes(
        paymentStatus
      )
    ) {
      filter.paymentStatus = paymentStatus;
    }

    if (customerId) {
      if (!mongoose.isValidObjectId(customerId)) {
        throw createError(
          400,
          "Invalid customer ID"
        );
      }

      filter.customer = customerId;
    }

    let query = Invoice.find(filter);

    if (req.user.role === "admin") {
      query = query.select(
        "+totalCost +totalProfit +items.purchasePrice"
      );
    }

    const [invoices, total] = await Promise.all([
      query
        .populate("createdBy", "name role")
        .sort({
          invoiceDate: -1,
          _id: -1,
        })
        .skip((page - 1) * limit)
        .limit(limit),

      Invoice.countDocuments(filter),
    ]);

    return res.json({
      success: true,

      invoices: invoices.map((invoice) =>
        sanitizeInvoice(invoice, req.user.role)
      ),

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
   GET INVOICE BY ID
========================================= */

const getInvoiceById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw createError(400, "Invalid invoice ID");
    }

    const filter = {
      _id: req.params.id,
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user._id;
    }

    let query = Invoice.findOne(filter);

    if (req.user.role === "admin") {
      query = query.select(
        "+totalCost +totalProfit +items.purchasePrice"
      );
    }

    const invoice = await query.populate(
      "createdBy",
      "name role"
    );

    if (!invoice) {
      throw createError(404, "Invoice not found");
    }

    return res.json({
      success: true,

      invoice: sanitizeInvoice(
        invoice,
        req.user.role
      ),
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET ADMIN BILLING STATISTICS
========================================= */

const getInvoiceStats = async (req, res) => {
  try {
    requireAdmin(req);

    const [result] = await Invoice.aggregate([
      {
        $match: {
          status: "COMPLETED",
        },
      },

      {
        $group: {
          _id: null,

          totalInvoices: {
            $sum: 1,
          },

          totalSales: {
            $sum: "$grandTotal",
          },

          totalGST: {
            $sum: "$totalGST",
          },

          totalProfit: {
            $sum: "$totalProfit",
          },

          totalDiscount: {
            $sum: "$discountAmount",
          },

          totalPaid: {
            $sum: "$paidAmount",
          },

          totalDue: {
            $sum: "$dueAmount",
          },

          paidInvoices: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "PAID"] },
                1,
                0,
              ],
            },
          },

          unpaidInvoices: {
            $sum: {
              $cond: [
                { $gt: ["$dueAmount", 0] },
                1,
                0,
              ],
            },
          },
        },
      },

      {
        $project: {
          _id: 0,
        },
      },
    ]);

    const stats = result || {
      totalInvoices: 0,
      totalSales: 0,
      totalGST: 0,
      totalProfit: 0,
      totalDiscount: 0,
      totalPaid: 0,
      totalDue: 0,
      paidInvoices: 0,
      unpaidInvoices: 0,
    };

    return res.json({
      success: true,
      stats,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET BUSINESS INFORMATION
========================================= */

const getBusinessInfo = async (req, res) => {
  try {
    const seller = getSeller();

    return res.json({
      success: true,
      business: seller,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  createInvoice,
  getInvoices,
  getInvoiceById,
  getInvoiceStats,
  getBusinessInfo,
};