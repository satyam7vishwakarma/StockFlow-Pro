const mongoose = require("mongoose");
const Customer = require("../models/Customer");

const {
  sanitizeCustomer,
  sanitizeCustomers,
} = require("../utils/financialSecurity");

/* =========================================
   ALLOWED CUSTOMER FIELDS
========================================= */

const allowedFields = [
  "name",
  "customerCode",
  "customerType",
  "companyName",
  "contactPerson",
  "phone",
  "alternatePhone",
  "email",
  "gstin",
  "panNumber",
  "billingAddress",
  "shippingAddress",
  "sameAsBilling",
  "paymentTerms",
  "creditLimit",
  "notes",
];

const addressFields = [
  "street",
  "city",
  "state",
  "pincode",
  "country",
];

/* =========================================
   HELPER FUNCTIONS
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

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* =========================================
   FILTER CUSTOMER DATA
========================================= */

const getCustomerData = (body = {}) => {
  const data = {};

  for (const field of allowedFields) {
    if (!Object.hasOwn(body, field)) continue;

    if (
      field === "billingAddress" ||
      field === "shippingAddress"
    ) {
      const address = body[field];

      if (
        !address ||
        typeof address !== "object" ||
        Array.isArray(address)
      ) {
        throw createError(`Invalid ${field}`);
      }

      for (const key of addressFields) {
        if (Object.hasOwn(address, key)) {
          data[`${field}.${key}`] = address[key];
        }
      }

    } else {
      data[field] = body[field];
    }
  }

  if (
    Object.hasOwn(data, "sameAsBilling") &&
    typeof data.sameAsBilling !== "boolean"
  ) {
    throw createError("Invalid sameAsBilling value");
  }

  return data;
};

/* =========================================
   ERROR HANDLER
========================================= */

const handleError = (res, error) => {
  console.error("Customer Error:", error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Customer code already exists",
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

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

/* =========================================
   CREATE CUSTOMER
========================================= */

exports.createCustomer = async (req, res) => {
  try {
    const data = getCustomerData(req.body);

    /* Protect staff credit settings */

    if (req.user.role !== "admin") {
      data.creditLimit = 0;
      data.paymentTerms = "Immediate";
    }

    /* Validate customer name */

    if (
      typeof data.name !== "string" ||
      !data.name.trim()
    ) {
      throw createError("Customer name is required");
    }

    /* Validate customer code */

    if (
      typeof data.customerCode !== "string" ||
      !data.customerCode.trim()
    ) {
      throw createError("Customer code is required");
    }

    data.name = data.name.trim();

    data.customerCode = data.customerCode
      .trim()
      .toUpperCase();

    /* Validate credit limit */

    if (Object.hasOwn(data, "creditLimit")) {
      if (
        typeof data.creditLimit !== "number" ||
        !Number.isFinite(data.creditLimit) ||
        data.creditLimit < 0
      ) {
        throw createError("Invalid credit limit");
      }
    }

    /* Create customer */

    const customer = new Customer({
      createdBy: req.user._id,
    });

    customer.set(data);

    await customer.save();

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",

      customer: sanitizeCustomer(
        customer,
        req.user.role
      ),
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET ALL CUSTOMERS - ROLE BASED
========================================= */

exports.getCustomers = async (req, res) => {
  try {
    const {
      search = "",
      status = "all",
      customerType = "all",
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    /* Search */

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
        { customerCode: regex },
        { companyName: regex },
        { contactPerson: regex },
        { phone: regex },
        { email: regex },
        { gstin: regex },
        { "billingAddress.city": regex },
      ];
    }

    /* Status filter */

    if (status === "active") {
      filter.isActive = true;
    }

    if (status === "inactive") {
      filter.isActive = false;
    }

    /* Customer type filter */

    if (
      customerType === "Individual" ||
      customerType === "Business"
    ) {
      filter.customerType = customerType;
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

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip(skip)
        .limit(pageLimit),

      Customer.countDocuments(filter),
    ]);

    /* Remove protected financial data */

    const safeCustomers = sanitizeCustomers(
      customers,
      req.user.role
    );

    return res.status(200).json({
      success: true,

      customers: safeCustomers,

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
   GET ACTIVE CUSTOMERS
   BILLING DROPDOWN
========================================= */

exports.getActiveCustomers = async (req, res) => {
  try {
    const customers = await Customer.find({
      isActive: true,
    })
      .select(
        "name customerCode customerType companyName phone"
      )
      .sort({
        name: 1,
        _id: 1,
      })
      .lean();

    const safeCustomers = sanitizeCustomers(
      customers,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      total: safeCustomers.length,
      customers: safeCustomers,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET SINGLE CUSTOMER - ROLE BASED
========================================= */

exports.getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid customer ID");
    }

    const customer = await Customer.findById(id);

    if (!customer) {
      throw createError("Customer not found", 404);
    }

    return res.status(200).json({
      success: true,

      customer: sanitizeCustomer(
        customer,
        req.user.role
      ),
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   UPDATE CUSTOMER
========================================= */

exports.updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid customer ID");
    }

    const customer = await Customer.findById(id);

    if (!customer) {
      throw createError("Customer not found", 404);
    }

    const data = getCustomerData(req.body);

    /* Protect staff financial settings */

    if (
      req.user.role !== "admin" &&
      (
        Object.hasOwn(data, "creditLimit") ||
        Object.hasOwn(data, "paymentTerms")
      )
    ) {
      throw createError(
        "Only admin can modify credit settings",
        403
      );
    }

    /* Validate customer name */

    if (Object.hasOwn(data, "name")) {
      if (
        typeof data.name !== "string" ||
        !data.name.trim()
      ) {
        throw createError("Customer name is required");
      }

      data.name = data.name.trim();
    }

    /* Validate customer code */

    if (Object.hasOwn(data, "customerCode")) {
      if (
        typeof data.customerCode !== "string" ||
        !data.customerCode.trim()
      ) {
        throw createError("Customer code is required");
      }

      data.customerCode = data.customerCode
        .trim()
        .toUpperCase();

      if (
        customer.totalOrders > 0 &&
        data.customerCode !== customer.customerCode
      ) {
        throw createError(
          "Cannot change customer code after purchase history exists",
          409
        );
      }
    }

    /* Credit limit validation */

    if (Object.hasOwn(data, "creditLimit")) {
      if (
        typeof data.creditLimit !== "number" ||
        !Number.isFinite(data.creditLimit) ||
        data.creditLimit < 0
      ) {
        throw createError("Invalid credit limit");
      }

      if (
        data.creditLimit < customer.outstandingBalance
      ) {
        throw createError(
          "Credit limit cannot be less than outstanding balance",
          409
        );
      }
    }

    /* Update customer */

    customer.set(data);

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",

      customer: sanitizeCustomer(
        customer,
        req.user.role
      ),
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   DEACTIVATE CUSTOMER - ADMIN ONLY
   SOFT DELETE
========================================= */

exports.deleteCustomer = async (req, res) => {
  try {
    requireAdmin(req);

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid customer ID");
    }

    /* Deactivate only if outstanding balance is zero */

    const customer = await Customer.findOneAndUpdate(
      {
        _id: id,
        isActive: true,
        outstandingBalance: 0,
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

    if (!customer) {
      const existing = await Customer.findOne({
        _id: id,
        isActive: true,
      });

      if (!existing) {
        throw createError(
          "Active customer not found",
          404
        );
      }

      return res.status(409).json({
        success: false,

        message:
          "Cannot deactivate customer with outstanding balance",

        outstandingBalance:
          existing.outstandingBalance,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer deactivated successfully",

      customer: sanitizeCustomer(
        customer,
        req.user.role
      ),
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   RESTORE CUSTOMER - ADMIN ONLY
========================================= */

exports.restoreCustomer = async (req, res) => {
  try {
    requireAdmin(req);

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid customer ID");
    }

    const customer = await Customer.findOneAndUpdate(
      {
        _id: id,
        isActive: false,
      },
      {
        $set: {
          isActive: true,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!customer) {
      throw createError(
        "Inactive customer not found",
        404
      );
    }

    return res.status(200).json({
      success: true,
      message: "Customer restored successfully",

      customer: sanitizeCustomer(
        customer,
        req.user.role
      ),
    });

  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   CUSTOMER STATISTICS - ADMIN ONLY
========================================= */

exports.getCustomerStats = async (req, res) => {
  try {
    requireAdmin(req);

    const result = await Customer.aggregate([
      {
        $group: {
          _id: null,

          totalCustomers: {
            $sum: 1,
          },

          activeCustomers: {
            $sum: {
              $cond: [
                { $eq: ["$isActive", true] },
                1,
                0,
              ],
            },
          },

          inactiveCustomers: {
            $sum: {
              $cond: [
                { $eq: ["$isActive", false] },
                1,
                0,
              ],
            },
          },

          individualCustomers: {
            $sum: {
              $cond: [
                {
                  $eq: [
                    "$customerType",
                    "Individual",
                  ],
                },
                1,
                0,
              ],
            },
          },

          businessCustomers: {
            $sum: {
              $cond: [
                {
                  $eq: [
                    "$customerType",
                    "Business",
                  ],
                },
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

          totalOutstanding: {
            $sum: "$outstandingBalance",
          },

          totalPurchases: {
            $sum: "$totalPurchases",
          },

          totalOrders: {
            $sum: "$totalOrders",
          },
        },
      },

      {
        $project: {
          _id: 0,
          totalCustomers: 1,
          activeCustomers: 1,
          inactiveCustomers: 1,
          individualCustomers: 1,
          businessCustomers: 1,
          totalCreditLimit: 1,
          totalOutstanding: 1,
          totalPurchases: 1,
          totalOrders: 1,
        },
      },
    ]);

    const stats = result[0] || {
      totalCustomers: 0,
      activeCustomers: 0,
      inactiveCustomers: 0,
      individualCustomers: 0,
      businessCustomers: 0,
      totalCreditLimit: 0,
      totalOutstanding: 0,
      totalPurchases: 0,
      totalOrders: 0,
    };

    return res.status(200).json({
      success: true,
      stats,
    });

  } catch (error) {
    return handleError(res, error);
  }
};