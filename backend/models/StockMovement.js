const mongoose = require("mongoose");

/* =========================================
   STOCK MOVEMENT SCHEMA
========================================= */

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      immutable: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },

    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      immutable: true,
    },

    movementType: {
      type: String,
      enum: [
        "STOCK_IN",
        "STOCK_OUT",
        "ADJUSTMENT",
      ],
      required: true,
      immutable: true,
    },

    reason: {
      type: String,
      enum: [
        "PURCHASE",
        "SALE",
        "CUSTOMER_RETURN",
        "SUPPLIER_RETURN",
        "DAMAGED",
        "EXPIRED",
        "LOST",
        "STOCK_CORRECTION",
        "OPENING_STOCK",
        "OTHER",
      ],
      required: true,
      immutable: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001,
      immutable: true,
    },

    previousStock: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    newStock: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    unit: {
      type: String,
      enum: [
        "pcs",
        "kg",
        "gram",
        "liter",
        "ml",
        "box",
        "pack",
        "meter",
      ],
      required: true,
      immutable: true,
    },

    purchasePrice: {
      type: Number,
      min: 0,
      default: 0,
      immutable: true,
    },

    sellingPrice: {
      type: Number,
      min: 0,
      default: 0,
      immutable: true,
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      default: null,
      immutable: true,
    },

    referenceNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
      immutable: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
      immutable: true,
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
  },

  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },

    toJSON: {
      virtuals: true,
    },

    toObject: {
      virtuals: true,
    },
  }
);

/* =========================================
   STOCK MOVEMENT VALIDATION
========================================= */

stockMovementSchema.pre("validate", function () {
  const values = [
    this.quantity,
    this.previousStock,
    this.newStock,
    this.purchasePrice,
    this.sellingPrice,
  ];

  if (values.some((value) => !Number.isFinite(value))) {
    this.invalidate(
      "quantity",
      "Stock values must be finite numbers"
    );

    return;
  }

  const difference =
    this.newStock - this.previousStock;

  const tolerance = 0.000001;

  if (
    this.movementType === "STOCK_IN" &&
    Math.abs(difference - this.quantity) > tolerance
  ) {
    this.invalidate(
      "newStock",
      "Invalid stock-in calculation"
    );
  }

  if (
    this.movementType === "STOCK_OUT" &&
    Math.abs(difference + this.quantity) > tolerance
  ) {
    this.invalidate(
      "newStock",
      "Invalid stock-out calculation"
    );
  }

  if (
    this.movementType === "ADJUSTMENT" &&
    Math.abs(
      Math.abs(difference) - this.quantity
    ) > tolerance
  ) {
    this.invalidate(
      "newStock",
      "Invalid stock adjustment"
    );
  }
});

/* =========================================
   VIRTUAL FIELDS
========================================= */

stockMovementSchema.virtual("stockChange").get(
  function () {
    return this.newStock - this.previousStock;
  }
);

stockMovementSchema.virtual("movementValue").get(
  function () {
    return Number(
      (this.quantity * this.purchasePrice).toFixed(2)
    );
  }
);

stockMovementSchema.virtual("direction").get(
  function () {
    if (this.newStock > this.previousStock) {
      return "IN";
    }

    if (this.newStock < this.previousStock) {
      return "OUT";
    }

    return "NONE";
  }
);

/* =========================================
   DATABASE INDEXES
========================================= */

stockMovementSchema.index({
  product: 1,
  createdAt: -1,
});

stockMovementSchema.index({
  movementType: 1,
  createdAt: -1,
});

stockMovementSchema.index({
  reason: 1,
});

stockMovementSchema.index({
  performedBy: 1,
});

stockMovementSchema.index({
  sku: 1,
});

stockMovementSchema.index({
  referenceNumber: 1,
});

stockMovementSchema.index({
  createdAt: -1,
});

/* =========================================
   EXPORT MODEL
========================================= */

module.exports = mongoose.model(
  "StockMovement",
  stockMovementSchema
);