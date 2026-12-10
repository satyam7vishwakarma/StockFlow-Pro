const mongoose = require("mongoose");

const Product = require("../models/Product");
const Category = require("../models/Category");
const Supplier = require("../models/Supplier");
const StockMovement = require("../models/StockMovement");

const {
  sanitizeProduct,
  sanitizeProducts,
} = require("../utils/financialSecurity");

/* =========================================
   ALLOWED PRODUCT FIELDS
========================================= */

const allowedFields = [
  "name",
  "sku",
  "barcode",
  "category",
  "description",
  "purchasePrice",
  "sellingPrice",
  "minStock",
  "unit",
  "gstRate",
  "hsnCode",
  "supplier",
  "image",
];

/* =========================================
   HELPER FUNCTIONS
========================================= */

const getProductData = (body = {}) => {
  const data = {};

  allowedFields.forEach((field) => {
    if (Object.hasOwn(body, field)) {
      data[field] = body[field];
    }
  });

  return data;
};

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validStock = (value) => {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1000000000 &&
    Math.abs(value - Number(value.toFixed(3))) < 0.0000001
  );
};

const requireAdmin = (req) => {
  if (req.user?.role !== "admin") {
    throw createError("Admin access required", 403);
  }
};

/* =========================================
   ERROR HANDLER
========================================= */

const handleError = (res, error) => {
  console.error(error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Product SKU already exists",
    });
  }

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
      message: "MongoDB transaction configuration required",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

/* =========================================
   CATEGORY VALIDATION
========================================= */

const validateCategory = async (
  categoryName,
  session = null
) => {
  if (
    typeof categoryName !== "string" ||
    !categoryName.trim()
  ) {
    return null;
  }

  const query = Category.findOne({
    name: categoryName.trim(),
    isActive: true,
  }).select("name");

  if (session) {
    query.session(session);
  }

  return await query;
};

/* =========================================
   SUPPLIER VALIDATION
========================================= */

const validateSupplier = async (
  supplierName,
  session = null
) => {
  if (typeof supplierName !== "string") {
    return {
      valid: false,
      message: "Invalid supplier value",
    };
  }

  const name = supplierName.trim();

  if (!name) {
    return {
      valid: true,
      supplier: "",
      supplierId: null,
    };
  }

  const query = Supplier.find({
    name,
    isActive: true,
  })
    .select("name supplierCode")
    .limit(2);

  if (session) {
    query.session(session);
  }

  const suppliers = await query;

  if (suppliers.length === 0) {
    return {
      valid: false,
      message: "Please select a valid active supplier",
    };
  }

  if (suppliers.length > 1) {
    return {
      valid: false,
      message: "Multiple suppliers have this name",
    };
  }

  return {
    valid: true,
    supplier: suppliers[0].name,
    supplierId: suppliers[0]._id,
  };
};

/* =========================================
   CREATE PRODUCT WITH OPENING STOCK
========================================= */

exports.createProduct = async (req, res) => {
  let session;

  try {
    requireAdmin(req);

    const data = getProductData(req.body);

    /* Validate SKU */

    if (
      typeof data.sku !== "string" ||
      !data.sku.trim()
    ) {
      throw createError("Product SKU is required");
    }

    data.sku = data.sku.trim().toUpperCase();

    if (data.sku.length > 95) {
      throw createError(
        "SKU cannot exceed 95 characters"
      );
    }

    /* Validate opening stock */

    const openingStock = Object.hasOwn(req.body, "stock")
      ? req.body.stock
      : 0;

    if (!validStock(openingStock)) {
      throw createError(
        "Invalid opening stock quantity"
      );
    }

    const unit = data.unit || "pcs";

    if (
      ["pcs", "box", "pack"].includes(unit) &&
      !Number.isInteger(openingStock)
    ) {
      throw createError(
        "Opening stock must be a whole number for this unit"
      );
    }

    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      /* Validate category */

      const category = await validateCategory(
        data.category,
        session
      );

      if (!category) {
        throw createError(
          "Please select a valid active category"
        );
      }

      /* Validate supplier */

      const supplierResult = await validateSupplier(
        Object.hasOwn(data, "supplier")
          ? data.supplier
          : "",
        session
      );

      if (!supplierResult.valid) {
        throw createError(supplierResult.message);
      }

      /* Create product */

      const product = new Product({
        ...data,
        category: category.name,
        supplier: supplierResult.supplier,
        stock: openingStock,
        isActive: true,
        createdBy: req.user._id,
      });

      await product.save({ session });

      /* Create opening stock movement */

      if (openingStock > 0) {
        const movement = new StockMovement({
          product: product._id,
          productName: product.name,
          sku: product.sku,

          movementType: "STOCK_IN",
          reason: "OPENING_STOCK",

          quantity: openingStock,
          previousStock: 0,
          newStock: openingStock,

          unit: product.unit,
          purchasePrice: product.purchasePrice,
          sellingPrice: product.sellingPrice,

          supplier: supplierResult.supplierId,

          referenceNumber: `OPEN-${product.sku}`,
          notes: "Opening stock during product creation",

          performedBy: req.user._id,
        });

        await movement.save({ session });
      }

      result = sanitizeProduct(
        product,
        req.user.role
      );
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product: result,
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
   GET ALL PRODUCTS - ROLE BASED DATA
========================================= */

exports.getProducts = async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      status = "",
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {
      isActive: true,
    };

    /* Search */

    if (
      typeof search === "string" &&
      search.trim()
    ) {
      const escapedSearch = search
        .trim()
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const regex = new RegExp(
        escapedSearch,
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

    /* Stock status filter */

    if (status === "low-stock") {
      filter.stock = { $gt: 0 };

      filter.$expr = {
        $lte: ["$stock", "$minStock"],
      };
    }

    if (status === "out-of-stock") {
      filter.stock = 0;
    }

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
          createdAt: -1,
          _id: -1,
        })
        .skip(skip)
        .limit(pageLimit),

      Product.countDocuments(filter),
    ]);

    /* Remove financial fields for staff */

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
   GET SINGLE PRODUCT - ROLE BASED DATA
========================================= */

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid product ID");
    }

    const product = await Product.findOne({
      _id: id,
      isActive: true,
    });

    if (!product) {
      throw createError("Product not found", 404);
    }

    return res.status(200).json({
      success: true,
      product: sanitizeProduct(
        product,
        req.user.role
      ),
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   UPDATE PRODUCT - ADMIN ONLY
========================================= */

exports.updateProduct = async (req, res) => {
  try {
    requireAdmin(req);

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid product ID");
    }

    const existingProduct = await Product.findOne({
      _id: id,
      isActive: true,
    });

    if (!existingProduct) {
      throw createError("Product not found", 404);
    }

    /* Block direct stock changes */

    if (Object.hasOwn(req.body, "stock")) {
      if (
        typeof req.body.stock !== "number" ||
        req.body.stock !== existingProduct.stock
      ) {
        throw createError(
          "Direct stock editing is not allowed. Use Inventory Management.",
          409
        );
      }
    }

    /* Prevent changing active status */

    if (
      Object.hasOwn(req.body, "isActive") &&
      req.body.isActive !== true
    ) {
      throw createError(
        "Use the product delete operation instead",
        409
      );
    }

    const data = getProductData(req.body);

    /* Protect SKU */

    if (Object.hasOwn(data, "sku")) {
      if (typeof data.sku !== "string") {
        throw createError("Invalid SKU");
      }

      if (
        data.sku.trim().toUpperCase() !==
        existingProduct.sku
      ) {
        throw createError(
          "Product SKU cannot be changed after creation",
          409
        );
      }

      delete data.sku;
    }

    /* Protect unit */

    if (Object.hasOwn(data, "unit")) {
      if (data.unit !== existingProduct.unit) {
        throw createError(
          "Product unit cannot be changed after creation",
          409
        );
      }

      delete data.unit;
    }

    /* Validate category */

    const categoryName = Object.hasOwn(data, "category")
      ? data.category
      : existingProduct.category;

    const category = await validateCategory(
      categoryName
    );

    if (!category) {
      throw createError(
        "Please select a valid active category"
      );
    }

    data.category = category.name;

    /* Validate supplier */

    if (Object.hasOwn(data, "supplier")) {
      if (typeof data.supplier !== "string") {
        throw createError("Invalid supplier value");
      }

      const newSupplier = data.supplier.trim();

      const existingSupplier =
        existingProduct.supplier || "";

      if (newSupplier !== existingSupplier) {
        const supplierResult =
          await validateSupplier(newSupplier);

        if (!supplierResult.valid) {
          throw createError(supplierResult.message);
        }

        data.supplier = supplierResult.supplier;

      } else {
        delete data.supplier;
      }
    }

    /* Update without modifying stock */

    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        isActive: true,
      },
      {
        $set: data,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      throw createError("Product not found", 404);
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: sanitizeProduct(
        product,
        req.user.role
      ),
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   DELETE PRODUCT - ADMIN ONLY
========================================= */

exports.deleteProduct = async (req, res) => {
  try {
    requireAdmin(req);

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid product ID");
    }

    /* Delete only when stock is zero */

    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        isActive: true,
        stock: 0,
      },
      {
        $set: {
          isActive: false,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      const existingProduct = await Product.findOne({
        _id: id,
        isActive: true,
      });

      if (!existingProduct) {
        throw createError("Product not found", 404);
      }

      throw createError(
        "Cannot delete a product with available stock. Resolve stock through Inventory Management first.",
        409
      );
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   PRODUCT STATISTICS - ROLE BASED
========================================= */

exports.getProductStats = async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";

    const groupFields = {
      _id: null,

      totalProducts: {
        $sum: 1,
      },

      totalStock: {
        $sum: "$stock",
      },

      lowStock: {
        $sum: {
          $cond: [
            {
              $and: [
                { $gt: ["$stock", 0] },
                {
                  $lte: ["$stock", "$minStock"],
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
    };

    const projectFields = {
      _id: 0,
      totalProducts: 1,
      totalStock: 1,
      lowStock: 1,
      outOfStock: 1,
    };

    /* Financial statistics only for admin */

    if (isAdmin) {
      groupFields.inventoryValue = {
        $sum: {
          $multiply: [
            "$purchasePrice",
            "$stock",
          ],
        },
      };

      projectFields.inventoryValue = 1;
    }

    const result = await Product.aggregate([
      {
        $match: {
          isActive: true,
        },
      },
      {
        $group: groupFields,
      },
      {
        $project: projectFields,
      },
    ]);

    const stats = result[0] || {
      totalProducts: 0,
      totalStock: 0,
      lowStock: 0,
      outOfStock: 0,

      ...(isAdmin
        ? { inventoryValue: 0 }
        : {}),
    };

    return res.status(200).json({
      success: true,
      stats,
    });

  } catch (error) {
    return handleError(res, error);
  }
};