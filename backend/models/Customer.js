const mongoose = require("mongoose");

/* =========================================
   OPTIONAL FIELD VALIDATION
========================================= */

const optionalMatch = (regex) => (value) => {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    regex.test(value)
  );
};

/* =========================================
   ADDRESS SCHEMA
========================================= */

const addressSchema = new mongoose.Schema(
  {
    street: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      default: "",
    },

    pincode: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: optionalMatch(/^[1-9][0-9]{5}$/),
        message: "Please enter a valid PIN code",
      },
    },

    country: {
      type: String,
      trim: true,
      default: "India",
    },
  },
  {
    _id: false,
  }
);

/* =========================================
   CUSTOMER SCHEMA
========================================= */

const customerSchema = new mongoose.Schema(
  {
    /* BASIC INFORMATION */

    name: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
      maxlength: 150,
    },

    customerCode: {
      type: String,
      required: [true, "Customer code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 30,
    },

    customerType: {
      type: String,
      enum: ["Individual", "Business"],
      default: "Individual",
    },

    companyName: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    contactPerson: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    /* CONTACT INFORMATION */

    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [
        /^\+?[0-9]{10,15}$/,
        "Please enter a valid phone number",
      ],
    },

    alternatePhone: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: optionalMatch(/^\+?[0-9]{10,15}$/),
        message: "Please enter a valid alternate phone number",
      },
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
      validate: {
        validator: optionalMatch(
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        ),
        message: "Please enter a valid email address",
      },
    },

    /* TAX INFORMATION */

    gstin: {
      type: String,
      uppercase: true,
      trim: true,
      default: "",
      validate: {
        validator: optionalMatch(
          /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
        ),
        message: "Please enter a valid GSTIN",
      },
    },

    panNumber: {
      type: String,
      uppercase: true,
      trim: true,
      default: "",
      validate: {
        validator: optionalMatch(
          /^[A-Z]{5}[0-9]{4}[A-Z]$/
        ),
        message: "Please enter a valid PAN number",
      },
    },

    /* ADDRESS INFORMATION */

    billingAddress: {
      type: addressSchema,
      default: () => ({}),
    },

    shippingAddress: {
      type: addressSchema,
      default: () => ({}),
    },

    sameAsBilling: {
      type: Boolean,
      default: true,
    },

    /* PAYMENT INFORMATION */

    paymentTerms: {
      type: String,
      enum: [
        "Immediate",
        "7 Days",
        "15 Days",
        "30 Days",
        "45 Days",
        "60 Days",
      ],
      default: "Immediate",
    },

    creditLimit: {
      type: Number,
      min: [0, "Credit limit cannot be negative"],
      default: 0,
    },

    /* PURCHASE STATISTICS */

    totalPurchases: {
      type: Number,
      min: 0,
      default: 0,
    },

    totalOrders: {
      type: Number,
      min: 0,
      default: 0,
    },

    outstandingBalance: {
      type: Number,
      min: 0,
      default: 0,
    },

    lastPurchaseDate: {
      type: Date,
      default: null,
    },

    /* ADDITIONAL INFORMATION */

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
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

    toJSON: {
      virtuals: true,
    },

    toObject: {
      virtuals: true,
    },
  }
);

/* =========================================
   BILLING ADDRESS VIRTUAL
========================================= */

customerSchema.virtual("fullBillingAddress").get(function () {
  const address = this.billingAddress || {};

  return [
    address.street,
    address.city,
    address.state,
    address.pincode,
    address.country,
  ]
    .filter(Boolean)
    .join(", ");
});

/* =========================================
   SHIPPING ADDRESS VIRTUAL
========================================= */

customerSchema.virtual("fullShippingAddress").get(function () {
  const address = this.sameAsBilling
    ? this.billingAddress
    : this.shippingAddress;

  return [
    address?.street,
    address?.city,
    address?.state,
    address?.pincode,
    address?.country,
  ]
    .filter(Boolean)
    .join(", ");
});

/* =========================================
   AVAILABLE CREDIT VIRTUAL
========================================= */

customerSchema.virtual("availableCredit").get(function () {
  return Math.max(
    0,
    this.creditLimit - this.outstandingBalance
  );
});

/* =========================================
   DATABASE INDEXES
========================================= */

customerSchema.index({ name: 1 });
customerSchema.index({ phone: 1 });
customerSchema.index({ email: 1 });
customerSchema.index({ gstin: 1 });
customerSchema.index({ customerType: 1 });
customerSchema.index({ isActive: 1 });
customerSchema.index({ createdAt: -1 });

/* =========================================
   EXPORT MODEL
========================================= */

module.exports = mongoose.model(
  "Customer",
  customerSchema
);