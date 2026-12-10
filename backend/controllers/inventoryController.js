const mongoose = require("mongoose");

const Product = require("../models/Product");
const Supplier = require("../models/Supplier");
const StockMovement = require("../models/StockMovement");

const {
  sanitizeProduct,
  sanitizeProducts,
} = require("../utils/financialSecurity");

/* =========================================
   COMMON HELPERS
========================================= */

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const requireAdmin = (req) => {
  if (req.user?.role !== "admin") {
    throw createError("Admin access required", 403);
  }
};

const handleError = (res, error) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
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
        "Inventory transactions require MongoDB replica set configuration",
    });
  }

  console.error("Inventory Error:", error);

  return res.status(500).json({
    success: false,
    message: "Inventory operation failed",
  });
};

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const roundStock = (value) =>
  Number(value.toFixed(3));

const validQuantity = (value) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1000000000 &&
  Math.abs(value - roundStock(value)) < 0.0000001;

/* =========================================
   MOVEMENT REASONS
========================================= */

const movementReasons = {
  STOCK_IN: [
    "PURCHASE",
    "CUSTOMER_RETURN",
    "OPENING_STOCK",
    "OTHER",
  ],

  STOCK_OUT: [
    "SALE",
    "SUPPLIER_RETURN",
    "DAMAGED",
    "EXPIRED",
    "LOST",
    "OTHER",
  ],

  ADJUSTMENT: [
    "STOCK_CORRECTION",
    "OTHER",
  ],
};

/* =========================================
   CREATE STOCK MOVEMENT - ADMIN ONLY
========================================= */

const createStockMovement = async (req, res) => {
  let session;

  try {
    requireAdmin(req);

    const {
      productId,
      movementType,
      reason,
      quantity,
      adjustedStock,
      supplierId,
      referenceNumber = "",
      notes = "",
    } = req.body || {};

    /* Validate product ID */

    if (!mongoose.isValidObjectId(productId)) {
      throw createError("Invalid product ID");
    }

    /* Validate movement type */

    if (
      typeof movementType !== "string" ||
      !Object.hasOwn(movementReasons, movementType)
    ) {
      throw createError("Invalid movement type");
    }

    /* Validate reason */

    if (!movementReasons[movementType].includes(reason)) {
      throw createError(
        "Invalid reason for selected movement type"
      );
    }

    /* Validate quantity */

    if (movementType === "ADJUSTMENT") {
      if (!validQuantity(adjustedStock)) {
        throw createError(
          "Adjusted stock must be a valid non-negative number with up to 3 decimal places"
        );
      }
    } else {
      if (
        !validQuantity(quantity) ||
        quantity < 0.001
      ) {
        throw createError(
          "Quantity must be greater than zero with up to 3 decimal places"
        );
      }
    }

    /* Validate reference number */

    if (
      typeof referenceNumber !== "string" ||
      referenceNumber.trim().length > 100
    ) {
      throw createError("Invalid reference number");
    }

    /* Validate notes */

    if (
      typeof notes !== "string" ||
      notes.trim().length > 2000
    ) {
      throw createError("Invalid notes");
    }

    /* Validate supplier ID */

    if (
      supplierId &&
      !mongoose.isValidObjectId(supplierId)
    ) {
      throw createError("Invalid supplier ID");
    }

    /* Start MongoDB transaction */

    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      const product = await Product.findOne({
        _id: productId,
        isActive: true,
      }).session(session);

      if (!product) {
        throw createError("Product not found", 404);
      }

      /* Validate supplier */

      let supplier = null;

      if (supplierId) {
        supplier = await Supplier.findOne({
          _id: supplierId,
          isActive: true,
        }).session(session);

        if (!supplier) {
          throw createError(
            "Active supplier not found",
            404
          );
        }
      }

      const previousStock = product.stock;

      if (!validQuantity(previousStock)) {
        throw createError(
          "Existing product stock requires correction before inventory transactions",
          409
        );
      }

      let newStock = previousStock;

      let movementQuantity = quantity;

      /* =========================================
         STOCK IN
      ========================================= */

      if (movementType === "STOCK_IN") {
        newStock = roundStock(
          previousStock + quantity
        );
      }

      /* =========================================
         STOCK OUT
      ========================================= */

      if (movementType === "STOCK_OUT") {
        if (quantity > previousStock) {
          throw createError(
            `Insufficient stock. Available stock: ${previousStock}`,
            409
          );
        }

        newStock = roundStock(
          previousStock - quantity
        );
      }

      /* =========================================
         STOCK ADJUSTMENT
      ========================================= */

      if (movementType === "ADJUSTMENT") {
        newStock = roundStock(adjustedStock);

        movementQuantity = roundStock(
          Math.abs(newStock - previousStock)
        );

        if (movementQuantity === 0) {
          throw createError(
            "Adjusted stock is same as current stock"
          );
        }
      }

      /* Validate final stock */

      if (!validQuantity(newStock)) {
        throw createError("Invalid final stock");
      }

      /* Whole number unit validation */

      const wholeNumberUnits = [
        "pcs",
        "box",
        "pack",
      ];

      if (
        wholeNumberUnits.includes(product.unit) &&
        (
          !Number.isInteger(movementQuantity) ||
          !Number.isInteger(newStock)
        )
      ) {
        throw createError(
          `Quantity must be a whole number for ${product.unit}`
        );
      }

      /* Update product stock */

      product.stock = newStock;

      await product.save({ session });

      /* Save stock movement history */

      const movement = new StockMovement({
        product: product._id,

        productName: product.name,

        sku: product.sku,

        movementType,

        reason,

        quantity: movementQuantity,

        previousStock,

        newStock,

        unit: product.unit,

        purchasePrice: product.purchasePrice,

        sellingPrice: product.sellingPrice,

        supplier: supplier?._id || null,

        referenceNumber: referenceNumber.trim(),

        notes: notes.trim(),

        performedBy: req.user._id,
      });

      await movement.save({ session });

      /* Prepare secure response */

      result = {
        product: sanitizeProduct(
          product,
          req.user.role
        ),

        movement: movement.toObject(),
      };
    });

    return res.status(201).json({
      success: true,
      message: "Stock movement completed successfully",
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
   GET INVENTORY PRODUCTS - ROLE BASED
========================================= */

const getInventoryProducts = async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      status = "all",
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {
      isActive: true,
    };

    /* Search products */

    if (
      typeof search === "string" &&
      search.trim()
    ) {
      const regex = new RegExp(
        escapeRegex(search.trim().slice(0, 100)),
        "i"
      );

      filter.$or = [
        { name: regex },
        { sku: regex },
        { barcode: regex },
      ];
    }

    /* Category filter */

    if (
      typeof category === "string" &&
      category.trim()
    ) {
      filter.category = category.trim();
    }

    /* Low stock filter */

    if (status === "low-stock") {
      filter.stock = { $gt: 0 };

      filter.$expr = {
        $lte: ["$stock", "$minStock"],
      };
    }

    /* Out of stock filter */

    if (status === "out-of-stock") {
      filter.stock = 0;
    }

    /* In stock filter */

    if (status === "in-stock") {
      filter.$expr = {
        $gt: ["$stock", "$minStock"],
      };
    }

    /* Pagination */

    const currentPage = Math.min(
      100000,
      Math.max(1, parseInt(page, 10) || 1)
    );

    const pageLimit = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 10)
    );

    const skip = (currentPage - 1) * pageLimit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({
          stock: 1,
          name: 1,
          _id: 1,
        })
        .skip(skip)
        .limit(pageLimit),

      Product.countDocuments(filter),
    ]);

    /* Remove protected financial data for staff */

    const safeProducts = sanitizeProducts(
      products,
      req.user.role
    );

    return res.status(200).json({
      success: true,

      products: safeProducts,

      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET STOCK MOVEMENT HISTORY - ADMIN ONLY
========================================= */

const getStockMovements = async (req, res) => {
  try {
    requireAdmin(req);

    const {
      search = "",
      productId,
      movementType = "all",
      reason = "all",
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    /* Search movement history */

    if (
      typeof search === "string" &&
      search.trim()
    ) {
      const regex = new RegExp(
        escapeRegex(search.trim().slice(0, 100)),
        "i"
      );

      filter.$or = [
        { productName: regex },
        { sku: regex },
        { referenceNumber: regex },
      ];
    }

    /* Product filter */

    if (productId) {
      if (!mongoose.isValidObjectId(productId)) {
        throw createError("Invalid product ID");
      }

      filter.product = productId;
    }

    /* Movement type filter */

    if (
      typeof movementType === "string" &&
      Object.hasOwn(movementReasons, movementType)
    ) {
      filter.movementType = movementType;
    }

    /* Reason filter */

    const allReasons = Object.values(
      movementReasons
    ).flat();

    if (allReasons.includes(reason)) {
      filter.reason = reason;
    }

    /* Date filter */

    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          throw createError("Invalid start date");
        }

        filter.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          throw createError("Invalid end date");
        }

        if (
          typeof endDate === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(endDate)
        ) {
          end.setUTCHours(23, 59, 59, 999);
        }

        filter.createdAt.$lte = end;
      }

      if (
        filter.createdAt.$gte &&
        filter.createdAt.$lte &&
        filter.createdAt.$gte > filter.createdAt.$lte
      ) {
        throw createError(
          "Start date cannot be after end date"
        );
      }
    }

    /* Pagination */

    const currentPage = Math.min(
      100000,
      Math.max(1, parseInt(page, 10) || 1)
    );

    const pageLimit = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 10)
    );

    const skip = (currentPage - 1) * pageLimit;

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .populate("performedBy", "name role")
        .populate("supplier", "name supplierCode")
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip(skip)
        .limit(pageLimit),

      StockMovement.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,

      movements,

      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET SINGLE STOCK MOVEMENT - ADMIN ONLY
========================================= */

const getStockMovementById = async (req, res) => {
  try {
    requireAdmin(req);

    if (!mongoose.isValidObjectId(req.params.id)) {
      throw createError("Invalid movement ID");
    }

    const movement = await StockMovement.findById(
      req.params.id
    )
      .populate("performedBy", "name role")
      .populate("supplier", "name supplierCode");

    if (!movement) {
      throw createError(
        "Stock movement not found",
        404
      );
    }

    return res.status(200).json({
      success: true,
      movement,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET LOW STOCK PRODUCTS - ROLE BASED
========================================= */

const getLowStockProducts = async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,

      $expr: {
        $lte: ["$stock", "$minStock"],
      },
    }).sort({
      stock: 1,
      name: 1,
    });

    /* Protect purchase price and profit */

    const safeProducts = sanitizeProducts(
      products,
      req.user.role
    );

    return res.status(200).json({
      success: true,

      total: safeProducts.length,

      products: safeProducts,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET INVENTORY STATISTICS - ADMIN ONLY
========================================= */

const getInventoryStats = async (req, res) => {
  try {
    requireAdmin(req);

    const [productStats, movementStats] =
      await Promise.all([

        Product.aggregate([
          {
            $match: {
              isActive: true,
            },
          },

          {
            $group: {
              _id: null,

              totalProducts: {
                $sum: 1,
              },

              totalStock: {
                $sum: "$stock",
              },

              inventoryValue: {
                $sum: {
                  $multiply: [
                    "$stock",
                    "$purchasePrice",
                  ],
                },
              },

              potentialSalesValue: {
                $sum: {
                  $multiply: [
                    "$stock",
                    "$sellingPrice",
                  ],
                },
              },

              lowStock: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $gt: ["$stock", 0] },
                        {
                          $lte: [
                            "$stock",
                            "$minStock",
                          ],
                        },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },

              outOfStock: {
                $sum: {
                  $cond: [
                    { $eq: ["$stock", 0] },
                    1,
                    0,
                  ],
                },
              },

              inStock: {
                $sum: {
                  $cond: [
                    {
                      $gt: [
                        "$stock",
                        "$minStock",
                      ],
                    },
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
        ]),

        StockMovement.aggregate([
          {
            $group: {
              _id: "$movementType",

              count: {
                $sum: 1,
              },
            },
          },
        ]),
      ]);

    const stats = productStats[0] || {
      totalProducts: 0,
      totalStock: 0,
      inventoryValue: 0,
      potentialSalesValue: 0,
      lowStock: 0,
      outOfStock: 0,
      inStock: 0,
    };

    const movements = {
      stockIn: 0,
      stockOut: 0,
      adjustments: 0,
    };

    movementStats.forEach((item) => {
      if (item._id === "STOCK_IN") {
        movements.stockIn = item.count;
      }

      if (item._id === "STOCK_OUT") {
        movements.stockOut = item.count;
      }

      if (item._id === "ADJUSTMENT") {
        movements.adjustments = item.count;
      }
    });

    return res.status(200).json({
      success: true,

      stats: {
        ...stats,

        ...movements,

        totalMovements:
          movements.stockIn +
          movements.stockOut +
          movements.adjustments,

        potentialProfit: Number(
          (
            stats.potentialSalesValue -
            stats.inventoryValue
          ).toFixed(2)
        ),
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
  createStockMovement,
  getInventoryProducts,
  getStockMovements,
  getStockMovementById,
  getLowStockProducts,
  getInventoryStats,
};