const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      immutable: true,
    },

    invoiceNumber: {
      type: String,
      required: true,
      immutable: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      immutable: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01,
      max: 1000000000,
      immutable: true,
      validate: {
        validator: Number.isFinite,
        message: "Invalid payment amount",
      },
    },

    paymentMethod: {
      type: String,
      enum: ["CASH", "UPI", "CARD", "BANK_TRANSFER"],
      required: true,
      immutable: true,
    },

    paymentReference: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
      immutable: true,
    },

    requestId: {
      type: String,
      required: true,
      maxlength: 100,
      immutable: true,
    },

    previousDue: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    remainingDue: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
      immutable: true,
    },

    receivedBy: {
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
  }
);

paymentSchema.index({
  invoice: 1,
  createdAt: -1,
});

paymentSchema.index({
  customer: 1,
  createdAt: -1,
});

paymentSchema.index(
  {
    invoice: 1,
    requestId: 1,
  },
  {
    unique: true,
  }
);

paymentSchema.pre("validate", function () {
  const expected = Math.round(
    (this.previousDue - this.amount) * 100
  ) / 100;

  if (
    !Number.isFinite(this.previousDue) ||
    !Number.isFinite(this.remainingDue) ||
    this.amount > this.previousDue ||
    Math.abs(expected - this.remainingDue) > 0.001
  ) {
    this.invalidate(
      "remainingDue",
      "Invalid payment balance"
    );
  }
});

module.exports = mongoose.model(
  "Payment",
  paymentSchema
);