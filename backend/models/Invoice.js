const mongoose = require("mongoose");

const invoiceItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    sku: {
      type: String,
      required: true,
      trim: true,
    },

    hsnCode: {
      type: String,
      default: "",
    },

    unit: {
      type: String,
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001,
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
      select: false,
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    gstRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxableAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    cgst: {
      type: Number,
      default: 0,
      min: 0,
    },

    sgst: {
      type: Number,
      default: 0,
      min: 0,
    },

    igst: {
      type: Number,
      default: 0,
      min: 0,
    },

    gstAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    total: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  }
);

/* =========================================
   INVOICE SCHEMA
========================================= */

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      immutable: true,
    },

    invoiceDate: {
      type: Date,
      default: Date.now,
      immutable: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
      default: "Walk-in Customer",
    },

    customerPhone: {
      type: String,
      default: "",
    },

    customerEmail: {
      type: String,
      default: "",
    },

    customerGSTIN: {
      type: String,
      default: "",
      uppercase: true,
    },

    billingAddress: {
      type: String,
      default: "",
    },

    shippingAddress: {
      type: String,
      default: "",
    },

    sellerName: {
      type: String,
      required: true,
      trim: true,
    },

    sellerGSTIN: {
      type: String,
      default: "",
      uppercase: true,
    },

    sellerAddress: {
      type: String,
      default: "",
    },

    sellerState: {
      type: String,
      required: true,
    },

    placeOfSupply: {
      type: String,
      required: true,
    },

    taxType: {
      type: String,
      enum: ["INTRA_STATE", "INTER_STATE"],
      required: true,
    },

    items: {
      type: [invoiceItemSchema],

      validate: {
        validator: function (items) {
          return (
            Array.isArray(items) &&
            items.length > 0 &&
            items.length <= 200
          );
        },

        message:
          "Invoice must contain between 1 and 200 items",
      },
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxableAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    totalCGST: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalSGST: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalIGST: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalGST: {
      type: Number,
      default: 0,
      min: 0,
    },

    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },

    totalCost: {
      type: Number,
      required: true,
      min: 0,
      select: false,
    },

    totalProfit: {
      type: Number,
      required: true,
      select: false,
    },

    paymentMethod: {
      type: String,

      enum: [
        "CASH",
        "UPI",
        "CARD",
        "BANK_TRANSFER",
        "CREDIT",
      ],

      required: true,
    },

    paymentStatus: {
      type: String,

      enum: [
        "PAID",
        "PARTIAL",
        "UNPAID",
      ],

      required: true,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    dueAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentReference: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    status: {
      type: String,
      enum: ["COMPLETED", "CANCELLED"],
      default: "COMPLETED",
    },

    cancellationReason: {
      type: String,
      default: "",
      maxlength: 500,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },

  {
    timestamps: true,

    toJSON: {
      virtuals: true,
    },

    toObject: {
      virtuals: true,
    },
  }
);

/* =========================================
   INVOICE VALIDATION
========================================= */

const roundMoney = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

invoiceSchema.pre("validate", function () {
  const moneyFields = [
    "subtotal",
    "discountAmount",
    "taxableAmount",
    "totalCGST",
    "totalSGST",
    "totalIGST",
    "totalGST",
    "grandTotal",
    "totalCost",
    "totalProfit",
    "paidAmount",
    "dueAmount",
  ];

  for (const field of moneyFields) {
    if (!Number.isFinite(this[field])) {
      this.invalidate(
        field,
        `${field} must be a valid number`
      );
    }
  }

  if (this.paidAmount > this.grandTotal) {
    this.invalidate(
      "paidAmount",
      "Paid amount cannot exceed invoice total"
    );
  }

  const expectedDue = roundMoney(
    this.grandTotal - this.paidAmount
  );

  if (
    Math.abs(this.dueAmount - expectedDue) >
    0.001
  ) {
    this.invalidate(
      "dueAmount",
      "Invalid due amount"
    );
  }

  const expectedGST = roundMoney(
    this.totalCGST +
      this.totalSGST +
      this.totalIGST
  );

  if (
    Math.abs(this.totalGST - expectedGST) >
    0.001
  ) {
    this.invalidate(
      "totalGST",
      "Invalid GST total"
    );
  }

  const expectedTotal = roundMoney(
    this.taxableAmount + this.totalGST
  );

  if (
    Math.abs(this.grandTotal - expectedTotal) >
    0.001
  ) {
    this.invalidate(
      "grandTotal",
      "Invalid invoice total"
    );
  }

  if (
    this.taxType === "INTRA_STATE" &&
    this.totalIGST !== 0
  ) {
    this.invalidate(
      "totalIGST",
      "IGST is not applicable to intra-state invoices"
    );
  }

  if (
    this.taxType === "INTER_STATE" &&
    (
      this.totalCGST !== 0 ||
      this.totalSGST !== 0
    )
  ) {
    this.invalidate(
      "taxType",
      "CGST and SGST are not applicable to inter-state invoices"
    );
  }

  if (this.dueAmount > 0 && !this.customer) {
    this.invalidate(
      "customer",
      "Customer is required for credit billing"
    );
  }

  const expectedStatus =
    this.dueAmount === 0
      ? "PAID"
      : this.paidAmount > 0
        ? "PARTIAL"
        : "UNPAID";

  if (this.paymentStatus !== expectedStatus) {
    this.invalidate(
      "paymentStatus",
      "Invalid payment status"
    );
  }
});

/* =========================================
   VIRTUAL FIELDS - FIXED
========================================= */

invoiceSchema.virtual("totalItems").get(function () {
  if (
    !this.isSelected("items") ||
    !Array.isArray(this.items)
  ) {
    return undefined;
  }

  return this.items.length;
});

/* =========================================
   DATABASE INDEXES
========================================= */

invoiceSchema.index({
  invoiceDate: -1,
});

invoiceSchema.index({
  customer: 1,
  invoiceDate: -1,
});

invoiceSchema.index({
  status: 1,
  invoiceDate: -1,
});

invoiceSchema.index({
  paymentStatus: 1,
});

invoiceSchema.index({
  createdBy: 1,
  invoiceDate: -1,
});

invoiceSchema.index({
  "items.product": 1,
});

module.exports = mongoose.model(
  "Invoice",
  invoiceSchema
);