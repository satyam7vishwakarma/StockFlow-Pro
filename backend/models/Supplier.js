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
   SUPPLIER SCHEMA
========================================= */

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Supplier name is required"],
      trim: true,
      maxlength: 150,
    },

    supplierCode: {
      type: String,
      required: [true, "Supplier code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 30,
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

    /* =====================================
       CONTACT INFORMATION
    ===================================== */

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

    /* =====================================
       TAX INFORMATION
    ===================================== */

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

    /* =====================================
       ADDRESS INFORMATION
    ===================================== */

    address: {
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

    /* =====================================
       PAYMENT INFORMATION
    ===================================== */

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

    /* =====================================
       ADDITIONAL INFORMATION
    ===================================== */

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
   FULL ADDRESS VIRTUAL
========================================= */

supplierSchema.virtual("fullAddress").get(function () {
  const address = this.address || {};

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
   DATABASE INDEXES
========================================= */

// Case-insensitive unique supplier name
supplierSchema.index(
  { name: 1 },
  {
    name: "unique_supplier_name_ci",
    unique: true,
    collation: {
      locale: "en",
      strength: 2,
    },
  }
);

supplierSchema.index({ companyName: 1 });
supplierSchema.index({ phone: 1 });
supplierSchema.index({ gstin: 1 });
supplierSchema.index({ isActive: 1 });

/* =========================================
   EXPORT MODEL
========================================= */

module.exports = mongoose.model(
  "Supplier",
  supplierSchema
);