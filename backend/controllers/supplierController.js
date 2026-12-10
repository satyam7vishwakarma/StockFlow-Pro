const mongoose = require("mongoose");

const Supplier = require("../models/Supplier");
const Product = require("../models/Product");

/* =========================================
   ALLOWED SUPPLIER FIELDS
========================================= */

const allowedFields = [
  "name",
  "supplierCode",
  "companyName",
  "contactPerson",
  "phone",
  "alternatePhone",
  "email",
  "gstin",
  "panNumber",
  "address",
  "paymentTerms",
  "creditLimit",
  "notes",
  "isActive",
];

const addressFields = [
  "street",
  "city",
  "state",
  "pincode",
  "country",
];

/* =========================================
   FILTER SUPPLIER DATA
========================================= */

const getSupplierData = (body = {}) => {
  const data = {};

  for (const field of allowedFields) {
    if (!Object.hasOwn(body, field)) continue;

    if (field === "address") {
      const address = body.address;

      if (
        !address ||
        typeof address !== "object" ||
        Array.isArray(address)
      ) {
        const error = new Error("Invalid address");
        error.statusCode = 400;
        throw error;
      }

      for (const key of addressFields) {
        if (Object.hasOwn(address, key)) {
          data[`address.${key}`] = address[key];
        }
      }
    } else {
      data[field] = body[field];
    }
  }

  return data;
};

/* =========================================
   ERROR HANDLER
========================================= */

const handleError = (res, error) => {
  console.error(error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: error.keyPattern?.name
        ? "Supplier name already exists"
        : "Supplier code already exists",
    });
  }

  if (
    error.statusCode === 400 ||
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

/* =========================================
   HELPER FUNCTIONS
========================================= */

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const findDuplicateName = async (name, excludeId) => {
  const filter = {
    name: new RegExp(`^${escapeRegex(name)}$`, "i"),
  };

  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  return Supplier.exists(filter);
};

const countLinkedProducts = async (supplierName) => {
  return Product.countDocuments({
    supplier: supplierName,
    isActive: true,
  });
};

/* =========================================
   CREATE SUPPLIER
========================================= */

exports.createSupplier = async (req, res) => {
  try {
    const data = getSupplierData(req.body);

    if (
      typeof data.name !== "string" ||
      !data.name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Supplier name is required",
      });
    }

    data.name = data.name.trim();

    const duplicate = await findDuplicateName(
      data.name
    );

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "Supplier name already exists",
      });
    }

    const supplier = new Supplier({
      createdBy: req.user._id,
    });

    supplier.set(data);

    await supplier.save();

    return res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      supplier,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET ALL SUPPLIERS
========================================= */

exports.getSuppliers = async (req, res) => {
  try {
    const {
      search = "",
      status = "all",
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    /* SEARCH */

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
        { supplierCode: regex },
        { companyName: regex },
        { contactPerson: regex },
        { phone: regex },
        { email: regex },
        { gstin: regex },
        { "address.city": regex },
      ];
    }

    /* STATUS FILTER */

    if (status === "active") {
      filter.isActive = true;
    }

    if (status === "inactive") {
      filter.isActive = false;
    }

    /* PAGINATION */

    const currentPage = Math.min(
      100000,
      Math.max(1, parseInt(page, 10) || 1)
    );

    const pageLimit = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 10)
    );

    const skip = (currentPage - 1) * pageLimit;

    const [suppliers, total] = await Promise.all([
      Supplier.find(filter)
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip(skip)
        .limit(pageLimit),

      Supplier.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      suppliers,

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
   GET ACTIVE SUPPLIERS
========================================= */

exports.getActiveSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find({
      isActive: true,
    })
      .select("name supplierCode companyName")
      .sort({
        name: 1,
        _id: 1,
      });

    return res.status(200).json({
      success: true,
      total: suppliers.length,
      suppliers,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET SINGLE SUPPLIER
========================================= */

exports.getSupplierById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findById(id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    return res.status(200).json({
      success: true,
      supplier,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   UPDATE SUPPLIER
========================================= */

exports.updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const existingSupplier =
      await Supplier.findById(id);

    if (!existingSupplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    const data = getSupplierData(req.body);

    /* VALIDATE SUPPLIER NAME */

    if (Object.hasOwn(data, "name")) {
      if (
        typeof data.name !== "string" ||
        !data.name.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Supplier name is required",
        });
      }

      data.name = data.name.trim();
    }

    /* VALIDATE ACTIVE STATUS */

    if (
      Object.hasOwn(data, "isActive") &&
      typeof data.isActive !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier status",
      });
    }

    const nameChanged =
      Object.hasOwn(data, "name") &&
      data.name !== existingSupplier.name;

    const deactivating =
      existingSupplier.isActive &&
      data.isActive === false;

    /* LINKED PRODUCT PROTECTION */

    if (nameChanged || deactivating) {
      const productCount =
        await countLinkedProducts(
          existingSupplier.name
        );

      if (productCount > 0) {
        return res.status(409).json({
          success: false,
          message: nameChanged
            ? "Cannot rename supplier linked to active products"
            : "Cannot deactivate supplier linked to active products",
          productCount,
        });
      }
    }

    /* DUPLICATE NAME PROTECTION */

    if (nameChanged) {
      const duplicate = await findDuplicateName(
        data.name,
        id
      );

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Supplier name already exists",
        });
      }
    }

    existingSupplier.set(data);

    await existingSupplier.save();

    return res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
      supplier: existingSupplier,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   DEACTIVATE SUPPLIER
========================================= */

exports.deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findOne({
      _id: id,
      isActive: true,
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Active supplier not found",
      });
    }

    /* CHECK LINKED PRODUCTS */

    const productCount =
      await countLinkedProducts(supplier.name);

    if (productCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot deactivate supplier linked to active products",
        productCount,
      });
    }

    supplier.isActive = false;

    await supplier.save();

    return res.status(200).json({
      success: true,
      message: "Supplier deactivated successfully",
      supplier,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   RESTORE SUPPLIER
========================================= */

exports.restoreSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findOne({
      _id: id,
      isActive: false,
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Inactive supplier not found",
      });
    }

    const duplicate = await findDuplicateName(
      supplier.name,
      id
    );

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "Another supplier has the same name",
      });
    }

    supplier.isActive = true;

    await supplier.save();

    return res.status(200).json({
      success: true,
      message: "Supplier restored successfully",
      supplier,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   SUPPLIER STATISTICS
========================================= */

exports.getSupplierStats = async (req, res) => {
  try {
    const result = await Supplier.aggregate([
      {
        $group: {
          _id: null,

          totalSuppliers: {
            $sum: 1,
          },

          activeSuppliers: {
            $sum: {
              $cond: [
                { $eq: ["$isActive", true] },
                1,
                0,
              ],
            },
          },

          inactiveSuppliers: {
            $sum: {
              $cond: [
                { $eq: ["$isActive", false] },
                1,
                0,
              ],
            },
          },

          totalCreditLimit: {
            $sum: {
              $cond: [
                { $eq: ["$isActive", true] },
                "$creditLimit",
                0,
              ],
            },
          },
        },
      },

      {
        $project: {
          _id: 0,
          totalSuppliers: 1,
          activeSuppliers: 1,
          inactiveSuppliers: 1,
          totalCreditLimit: 1,
        },
      },
    ]);

    const stats = result[0] || {
      totalSuppliers: 0,
      activeSuppliers: 0,
      inactiveSuppliers: 0,
      totalCreditLimit: 0,
    };

    return res.status(200).json({
      success: true,
      stats,
    });

  } catch (error) {
    return handleError(res, error);
  }
};