const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: 200,
    },

    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },

    barcode: {
      type: String,
      trim: true,
      default: "",
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    minStock: {
      type: Number,
      min: 0,
      default: 10,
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
      default: "pcs",
    },

    gstRate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    hsnCode: {
      type: String,
      trim: true,
      default: "",
    },

    supplier: {
      type: String,
      trim: true,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Automatic low stock detection
productSchema.virtual("isLowStock").get(function () {
  return this.stock <= this.minStock;
});

// Automatic stock status
productSchema.virtual("stockStatus").get(function () {
  if (this.stock === 0) {
    return "Out of Stock";
  }

  if (this.stock <= this.minStock) {
    return "Low Stock";
  }

  return "In Stock";
});

// Profit per unit before tax and other expenses
productSchema.virtual("profit").get(function () {
  return this.sellingPrice - this.purchasePrice;
});

// Database indexes
productSchema.index({ name: 1 });
productSchema.index({ category: 1 });
productSchema.index({ stock: 1 });

module.exports = mongoose.model(
  "Product",
  productSchema
);