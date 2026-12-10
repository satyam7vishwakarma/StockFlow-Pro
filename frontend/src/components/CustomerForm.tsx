import { useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  Save,
  Loader2,
  Users,
  Building2,
  Phone,
  MapPin,
  Receipt,
  IndianRupee,
  FileText,
  Lock,
  AlertTriangle,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

import {
  createCustomer,
  updateCustomer,
} from "../services/customerService";

import type {
  Customer,
  CustomerFormData,
  CustomerAddress,
  CustomerType,
  PaymentTerms,
} from "../types/customer";

/* =========================================
   COMPONENT PROPS
========================================= */

interface CustomerFormProps {
  customer?: Customer | null;
  onClose: () => void;
  onSuccess: () => void;
}

/* =========================================
   INITIAL DATA
========================================= */

const initialAddress: CustomerAddress = {
  street: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
};

const initialData: CustomerFormData = {
  name: "",
  customerCode: "",
  customerType: "Individual",
  companyName: "",
  contactPerson: "",

  phone: "",
  alternatePhone: "",
  email: "",

  gstin: "",
  panNumber: "",

  billingAddress: { ...initialAddress },
  shippingAddress: { ...initialAddress },

  sameAsBilling: true,

  paymentTerms: "Immediate",
  creditLimit: 0,

  notes: "",
};

const paymentTerms: PaymentTerms[] = [
  "Immediate",
  "7 Days",
  "15 Days",
  "30 Days",
  "45 Days",
  "60 Days",
];

/* =========================================
   COMMON STYLES
========================================= */

const inputStyle =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelStyle =
  "mb-2 block text-sm font-medium text-slate-700";

const sectionStyle =
  "border-t border-slate-200 pt-6";

const headingStyle =
  "mb-4 flex items-center gap-2 text-lg font-semibold text-slate-800";

/* =========================================
   FINANCIAL HELPERS
========================================= */

const isValidNumber = (
  value: unknown
): value is number => {
  return (
    typeof value === "number" &&
    Number.isFinite(value)
  );
};

const currency = (value?: number): string => {
  if (!isValidNumber(value)) {
    return "Unavailable";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
};

/* =========================================
   CUSTOMER FORM
========================================= */

export default function CustomerForm({
  customer,
  onClose,
  onSuccess,
}: CustomerFormProps) {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const isEditing = Boolean(customer);

  const customerCodeLocked =
    (customer?.totalOrders ?? 0) > 0;

  const outstandingBalance =
    customer?.outstandingBalance;

  const financialDataMissing =
    isAdmin &&
    Boolean(customer) &&
    (
      !isValidNumber(customer?.creditLimit) ||
      !isValidNumber(customer?.outstandingBalance) ||
      !customer?.paymentTerms ||
      !paymentTerms.includes(customer.paymentTerms)
    );

  const [loading, setLoading] =
    useState(false);

  /* =========================================
     FORM STATE
  ========================================= */

  const [formData, setFormData] =
    useState<CustomerFormData>(() => {
      if (!customer) {
        return {
          ...initialData,

          billingAddress: {
            ...initialAddress,
          },

          shippingAddress: {
            ...initialAddress,
          },
        };
      }

      return {
        name: customer.name,

        customerCode: customer.customerCode,

        customerType: customer.customerType,

        companyName:
          customer.companyName ?? "",

        contactPerson:
          customer.contactPerson ?? "",

        phone: customer.phone,

        alternatePhone:
          customer.alternatePhone ?? "",

        email: customer.email ?? "",

        gstin: customer.gstin ?? "",

        panNumber: customer.panNumber ?? "",

        billingAddress: {
          ...initialAddress,
          ...customer.billingAddress,
        },

        shippingAddress: {
          ...initialAddress,
          ...customer.shippingAddress,
        },

        sameAsBilling:
          customer.sameAsBilling,

        paymentTerms: isAdmin
          ? customer.paymentTerms
          : undefined,

        creditLimit: isAdmin
          ? customer.creditLimit
          : undefined,

        notes: customer.notes ?? "",
      };
    });

  /* =========================================
     AVAILABLE CREDIT CALCULATION
  ========================================= */

  const availableCredit =
    isAdmin &&
    isValidNumber(formData.creditLimit) &&
    isValidNumber(outstandingBalance)
      ? Math.max(
          0,
          formData.creditLimit -
            outstandingBalance
        )
      : undefined;

  /* =========================================
     HANDLE INPUT CHANGE
  ========================================= */

  function handleChange<
    K extends keyof CustomerFormData
  >(
    field: K,
    value: CustomerFormData[K]
  ) {
    if (!user || loading) return;

    /* Staff financial field protection */

    if (
      !isAdmin &&
      (
        field === "creditLimit" ||
        field === "paymentTerms"
      )
    ) {
      return;
    }

    /* Existing order history protection */

    if (
      field === "customerCode" &&
      customerCodeLocked
    ) {
      return;
    }

    setFormData((previous) => ({
      ...previous,

      [field]: value,
    }));
  }

  /* =========================================
     HANDLE ADDRESS CHANGE
  ========================================= */

  function handleAddressChange(
    addressType:
      | "billingAddress"
      | "shippingAddress",

    field: keyof CustomerAddress,

    value: string
  ) {
    if (!user || loading) return;

    setFormData((previous) => ({
      ...previous,

      [addressType]: {
        ...previous[addressType],

        [field]: value,
      },
    }));
  }

  /* =========================================
     FORM VALIDATION
  ========================================= */

  const validateForm = (): boolean => {
    if (!user) {
      toast.error("Please login again");

      return false;
    }

    if (!formData.name.trim()) {
      toast.error(
        "Customer name is required"
      );

      return false;
    }

    if (!formData.customerCode.trim()) {
      toast.error(
        "Customer code is required"
      );

      return false;
    }

    if (
      formData.customerCode.trim().length > 30
    ) {
      toast.error(
        "Customer code cannot exceed 30 characters"
      );

      return false;
    }

    if (
      customer &&
      customerCodeLocked &&
      formData.customerCode
        .trim()
        .toUpperCase() !== customer.customerCode
    ) {
      toast.error(
        "Customer code cannot be changed after orders exist"
      );

      return false;
    }

    /* Phone validation */

    const phoneRegex =
      /^\+?[0-9]{10,15}$/;

    if (
      !phoneRegex.test(
        formData.phone.trim()
      )
    ) {
      toast.error(
        "Please enter a valid phone number"
      );

      return false;
    }

    if (
      formData.alternatePhone.trim() &&
      !phoneRegex.test(
        formData.alternatePhone.trim()
      )
    ) {
      toast.error(
        "Please enter a valid alternate phone"
      );

      return false;
    }

    /* Email validation */

    if (
      formData.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        formData.email.trim()
      )
    ) {
      toast.error(
        "Please enter a valid email address"
      );

      return false;
    }

    /* GSTIN validation */

    if (
      formData.gstin.trim() &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
        formData.gstin
          .trim()
          .toUpperCase()
      )
    ) {
      toast.error(
        "Please enter a valid GSTIN"
      );

      return false;
    }

    /* PAN validation */

    if (
      formData.panNumber.trim() &&
      !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(
        formData.panNumber
          .trim()
          .toUpperCase()
      )
    ) {
      toast.error(
        "Please enter a valid PAN number"
      );

      return false;
    }

    /* PIN code validation */

    const pincodeRegex =
      /^[1-9][0-9]{5}$/;

    if (
      formData.billingAddress.pincode.trim() &&
      !pincodeRegex.test(
        formData.billingAddress.pincode.trim()
      )
    ) {
      toast.error(
        "Invalid billing PIN code"
      );

      return false;
    }

    if (
      !formData.sameAsBilling &&
      formData.shippingAddress.pincode.trim() &&
      !pincodeRegex.test(
        formData.shippingAddress.pincode.trim()
      )
    ) {
      toast.error(
        "Invalid shipping PIN code"
      );

      return false;
    }

    /* =========================================
       ADMIN FINANCIAL VALIDATION
    ========================================= */

    if (isAdmin) {
      if (financialDataMissing) {
        toast.error(
          "Financial data is unavailable. Refresh the customer list."
        );

        return false;
      }

      const creditLimit =
        formData.creditLimit;

      if (
        !isValidNumber(creditLimit) ||
        creditLimit < 0
      ) {
        toast.error(
          "Invalid credit limit"
        );

        return false;
      }

      if (
        !formData.paymentTerms ||
        !paymentTerms.includes(
          formData.paymentTerms
        )
      ) {
        toast.error(
          "Select valid payment terms"
        );

        return false;
      }

      if (customer) {
        if (
          !isValidNumber(
            outstandingBalance
          )
        ) {
          toast.error(
            "Outstanding balance is unavailable"
          );

          return false;
        }

        if (
          creditLimit <
          outstandingBalance
        ) {
          toast.error(
            "Credit limit cannot be less than outstanding balance"
          );

          return false;
        }
      }
    }

    return true;
  };

  /* =========================================
     CLEAN ADDRESS
  ========================================= */

  const cleanAddress = (
    address: CustomerAddress
  ): CustomerAddress => ({
    street: address.street.trim(),

    city: address.city.trim(),

    state: address.state.trim(),

    pincode: address.pincode.trim(),

    country:
      address.country.trim() || "India",
  });

  /* =========================================
     SUBMIT FORM
  ========================================= */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (loading) return;

    if (!validateForm()) return;

    setLoading(true);

    try {
      const billingAddress =
        cleanAddress(
          formData.billingAddress
        );

      const shippingAddress =
        formData.sameAsBilling
          ? { ...billingAddress }
          : cleanAddress(
              formData.shippingAddress
            );

      const data: CustomerFormData = {
        ...formData,

        name: formData.name.trim(),

        customerCode:
          formData.customerCode
            .trim()
            .toUpperCase(),

        companyName:
          formData.companyName.trim(),

        contactPerson:
          formData.contactPerson.trim(),

        phone:
          formData.phone.trim(),

        alternatePhone:
          formData.alternatePhone.trim(),

        email:
          formData.email
            .trim()
            .toLowerCase(),

        gstin:
          formData.gstin
            .trim()
            .toUpperCase(),

        panNumber:
          formData.panNumber
            .trim()
            .toUpperCase(),

        billingAddress,

        shippingAddress,

        notes: formData.notes.trim(),
      };

      /* =========================================
         UPDATE CUSTOMER
      ========================================= */

      if (customer) {
        const updateData:
          Partial<CustomerFormData> = {
            ...data,
          };

        /* Staff cannot update financial data */

        if (!isAdmin) {
          delete updateData.creditLimit;

          delete updateData.paymentTerms;
        }

        /* Do not send locked customer code */

        if (customerCodeLocked) {
          delete updateData.customerCode;
        }

        await updateCustomer(
          customer._id,

          updateData
        );

        toast.success(
          "Customer updated successfully"
        );
      } else {
        /* =========================================
           CREATE CUSTOMER
        ========================================= */

        if (!isAdmin) {
          data.creditLimit = 0;

          data.paymentTerms =
            "Immediate";
        }

        await createCustomer(data);

        toast.success(
          "Customer added successfully"
        );
      }

      onSuccess();

      onClose();
    } catch (error) {
      const message =
        axios.isAxiosError(error)
          ? error.response?.data?.message
          : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Failed to save customer"
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================
     ADDRESS FIELDS
  ========================================= */

  const renderAddressFields = (
    addressType:
      | "billingAddress"
      | "shippingAddress"
  ) => {
    const address =
      formData[addressType];

    return (
      <div className="grid gap-4 md:grid-cols-2">

        {/* STREET */}

        <label className="md:col-span-2">

          <span className={labelStyle}>
            Street Address
          </span>

          <textarea
            rows={2}
            maxLength={300}
            value={address.street}
            onChange={(event) =>
              handleAddressChange(
                addressType,

                "street",

                event.target.value
              )
            }
            placeholder="House, building, street and area"
            className={inputStyle}
          />

        </label>

        {/* CITY */}

        <label>

          <span className={labelStyle}>
            City
          </span>

          <input
            type="text"
            value={address.city}
            onChange={(event) =>
              handleAddressChange(
                addressType,

                "city",

                event.target.value
              )
            }
            placeholder="Enter city"
            className={inputStyle}
          />

        </label>

        {/* STATE */}

        <label>

          <span className={labelStyle}>
            State
          </span>

          <input
            type="text"
            value={address.state}
            onChange={(event) =>
              handleAddressChange(
                addressType,

                "state",

                event.target.value
              )
            }
            placeholder="Enter state"
            className={inputStyle}
          />

        </label>

        {/* PIN CODE */}

        <label>

          <span className={labelStyle}>
            PIN Code
          </span>

          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={address.pincode}
            onChange={(event) =>
              handleAddressChange(
                addressType,

                "pincode",

                event.target.value
              )
            }
            placeholder="400001"
            className={inputStyle}
          />

        </label>

        {/* COUNTRY */}

        <label>

          <span className={labelStyle}>
            Country
          </span>

          <input
            type="text"
            value={address.country}
            onChange={(event) =>
              handleAddressChange(
                addressType,

                "country",

                event.target.value
              )
            }
            className={inputStyle}
          />

        </label>

      </div>
    );
  };

  /* =========================================
     AUTHENTICATION PROTECTION
  ========================================= */

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

          <Lock
            size={32}
            className="mb-4 text-red-600"
          />

          <h2 className="text-xl font-bold text-slate-900">
            Authentication Required
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Please login again to manage customers.
          </p>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-white"
          >
            Close
          </button>

        </div>

      </div>
    );
  }

  /* =========================================
     FORM UI
  ========================================= */

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-form-title"
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        {/* HEADER */}

        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-6">

          <div className="flex items-center gap-4">

            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">

              <Users size={26} />

            </div>

            <div>

              <h2
                id="customer-form-title"
                className="text-2xl font-bold text-slate-900"
              >

                {isEditing
                  ? "Edit Customer"
                  : "Add New Customer"}

              </h2>

              <p className="mt-1 text-sm text-slate-500">

                Manage customer and billing details

              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Close customer form"
            disabled={loading}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >

            <X size={24} />

          </button>

        </header>

        {/* FORM */}

        <form onSubmit={handleSubmit}>

          <fieldset
            disabled={
              loading ||
              financialDataMissing
            }
            className="min-w-0 space-y-6 p-6"
          >

            {/* FINANCIAL DATA WARNING */}

            {financialDataMissing && (

              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

                <AlertTriangle
                  size={22}
                  className="shrink-0 text-red-600"
                />

                <div>

                  <h3 className="font-semibold text-red-900">

                    Financial Data Unavailable

                  </h3>

                  <p className="mt-1 text-sm text-red-700">

                    Customer financial information is
                    missing. Close this form and refresh
                    the customer list before editing.

                  </p>

                </div>

              </div>

            )}

            {/* BASIC INFORMATION */}

            <section>

              <h3 className={headingStyle}>

                <Building2
                  size={21}
                  className="text-blue-600"
                />

                Basic Information

              </h3>

              <div className="grid gap-4 md:grid-cols-2">

                {/* CUSTOMER NAME */}

                <label>

                  <span className={labelStyle}>
                    Customer Name *
                  </span>

                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={formData.name}
                    onChange={(event) =>
                      handleChange(
                        "name",

                        event.target.value
                      )
                    }
                    placeholder="Enter customer name"
                    className={inputStyle}
                  />

                </label>

                {/* CUSTOMER CODE */}

                <label>

                  <span className={`${labelStyle} flex items-center gap-2`}>

                    Customer Code *

                    {customerCodeLocked && (

                      <Lock
                        size={14}
                        className="text-slate-400"
                      />

                    )}

                  </span>

                  <input
                    type="text"
                    required
                    maxLength={30}
                    disabled={
                      customerCodeLocked
                    }
                    value={
                      formData.customerCode
                    }
                    onChange={(event) =>
                      handleChange(
                        "customerCode",

                        event.target.value.toUpperCase()
                      )
                    }
                    placeholder="CUS002"
                    className={inputStyle}
                  />

                  {customerCodeLocked && (

                    <p className="mt-1 text-xs text-slate-500">

                      Customer code is locked because
                      purchase history exists.

                    </p>

                  )}

                </label>

                {/* CUSTOMER TYPE */}

                <label>

                  <span className={labelStyle}>
                    Customer Type
                  </span>

                  <select
                    value={
                      formData.customerType
                    }
                    onChange={(event) =>
                      handleChange(
                        "customerType",

                        event.target.value as CustomerType
                      )
                    }
                    className={inputStyle}
                  >

                    <option value="Individual">
                      Individual
                    </option>

                    <option value="Business">
                      Business
                    </option>

                  </select>

                </label>

                {/* COMPANY NAME */}

                <label>

                  <span className={labelStyle}>
                    Company Name
                  </span>

                  <input
                    type="text"
                    maxLength={200}
                    value={
                      formData.companyName
                    }
                    onChange={(event) =>
                      handleChange(
                        "companyName",

                        event.target.value
                      )
                    }
                    placeholder="Company or business name"
                    className={inputStyle}
                  />

                </label>

                {/* CONTACT PERSON */}

                <label className="md:col-span-2">

                  <span className={labelStyle}>
                    Contact Person
                  </span>

                  <input
                    type="text"
                    maxLength={100}
                    value={
                      formData.contactPerson
                    }
                    onChange={(event) =>
                      handleChange(
                        "contactPerson",

                        event.target.value
                      )
                    }
                    placeholder="Enter contact person"
                    className={inputStyle}
                  />

                </label>

              </div>

            </section>

            {/* CONTACT INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>

                <Phone
                  size={21}
                  className="text-green-600"
                />

                Contact Information

              </h3>

              <div className="grid gap-4 md:grid-cols-2">

                {/* PHONE NUMBER */}

                <label>

                  <span className={labelStyle}>
                    Phone Number *
                  </span>

                  <input
                    type="tel"
                    required
                    maxLength={16}
                    value={formData.phone}
                    onChange={(event) =>
                      handleChange(
                        "phone",

                        event.target.value
                      )
                    }
                    placeholder="Enter phone number"
                    className={inputStyle}
                  />

                </label>

                {/* ALTERNATE PHONE */}

                <label>

                  <span className={labelStyle}>
                    Alternate Phone
                  </span>

                  <input
                    type="tel"
                    maxLength={16}
                    value={
                      formData.alternatePhone
                    }
                    onChange={(event) =>
                      handleChange(
                        "alternatePhone",

                        event.target.value
                      )
                    }
                    placeholder="Optional"
                    className={inputStyle}
                  />

                </label>

                {/* EMAIL ADDRESS */}

                <label className="md:col-span-2">

                  <span className={labelStyle}>
                    Email Address
                  </span>

                  <input
                    type="email"
                    value={formData.email}
                    onChange={(event) =>
                      handleChange(
                        "email",

                        event.target.value
                      )
                    }
                    placeholder="customer@example.com"
                    className={inputStyle}
                  />

                </label>

              </div>

            </section>

            {/* TAX INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>

                <Receipt
                  size={21}
                  className="text-purple-600"
                />

                Tax Information

              </h3>

              <div className="grid gap-4 md:grid-cols-2">

                {/* GSTIN */}

                <label>

                  <span className={labelStyle}>
                    GSTIN (Optional)
                  </span>

                  <input
                    type="text"
                    maxLength={15}
                    value={formData.gstin}
                    onChange={(event) =>
                      handleChange(
                        "gstin",

                        event.target.value.toUpperCase()
                      )
                    }
                    placeholder="Enter GSTIN if applicable"
                    className={inputStyle}
                  />

                </label>

                {/* PAN NUMBER */}

                <label>

                  <span className={labelStyle}>
                    PAN Number (Optional)
                  </span>

                  <input
                    type="text"
                    maxLength={10}
                    value={formData.panNumber}
                    onChange={(event) =>
                      handleChange(
                        "panNumber",

                        event.target.value.toUpperCase()
                      )
                    }
                    placeholder="Enter PAN if applicable"
                    className={inputStyle}
                  />

                </label>

              </div>

            </section>

            {/* BILLING ADDRESS */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>

                <MapPin
                  size={21}
                  className="text-red-600"
                />

                Billing Address

              </h3>

              {renderAddressFields(
                "billingAddress"
              )}

            </section>

            {/* SHIPPING ADDRESS */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>

                <MapPin
                  size={21}
                  className="text-orange-600"
                />

                Shipping Address

              </h3>

              <label className="mb-4 flex cursor-pointer items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                <input
                  type="checkbox"
                  checked={
                    formData.sameAsBilling
                  }
                  onChange={(event) =>
                    handleChange(
                      "sameAsBilling",

                      event.target.checked
                    )
                  }
                  className="h-5 w-5 accent-blue-600"
                />

                <span className="text-sm font-medium text-blue-800">

                  Same as Billing Address

                </span>

              </label>

              {!formData.sameAsBilling &&

                renderAddressFields(
                  "shippingAddress"
                )}

            </section>

            {/* =========================================
                ADMIN ONLY PAYMENT INFORMATION
            ========================================= */}

            {isAdmin && (

              <section className={sectionStyle}>

                <h3 className={headingStyle}>

                  <IndianRupee
                    size={21}
                    className="text-green-600"
                  />

                  Payment Information

                </h3>

                <div className="grid gap-4 md:grid-cols-2">

                  {/* PAYMENT TERMS */}

                  <label>

                    <span className={labelStyle}>
                      Payment Terms
                    </span>

                    <select
                      required
                      value={
                        formData.paymentTerms ?? ""
                      }
                      onChange={(event) =>
                        handleChange(
                          "paymentTerms",

                          event.target.value as PaymentTerms
                        )
                      }
                      className={inputStyle}
                    >

                      <option value="" disabled>

                        Select payment terms

                      </option>

                      {paymentTerms.map((term) => (

                        <option
                          key={term}
                          value={term}
                        >

                          {term}

                        </option>

                      ))}

                    </select>

                  </label>

                  {/* CREDIT LIMIT */}

                  <label>

                    <span className={labelStyle}>
                      Credit Limit (₹)
                    </span>

                    <input
                      type="number"
                      required
                      min={
                        isValidNumber(
                          outstandingBalance
                        )
                          ? Math.max(
                              0,

                              outstandingBalance
                            )
                          : 0
                      }
                      step="0.01"
                      value={
                        formData.creditLimit ?? ""
                      }
                      onChange={(event) =>
                        handleChange(
                          "creditLimit",

                          event.target.value === ""
                            ? undefined
                            : Number(
                                event.target.value
                              )
                        )
                      }
                      className={inputStyle}
                    />

                  </label>

                </div>

                {/* EXISTING CUSTOMER FINANCIAL DETAILS */}

                {customer && (

                  <div className="mt-4 grid gap-3 rounded-xl bg-slate-100 p-4 sm:grid-cols-2">

                    {/* OUTSTANDING BALANCE */}

                    <div>

                      <p className="text-sm text-slate-500">

                        Outstanding Balance

                      </p>

                      <p
                        className={`mt-1 text-xl font-bold ${
                          !isValidNumber(
                            outstandingBalance
                          )
                            ? "text-slate-500"
                            : outstandingBalance > 0
                              ? "text-red-600"
                              : "text-green-600"
                        }`}
                      >

                        {currency(
                          outstandingBalance
                        )}

                      </p>

                    </div>

                    {/* AVAILABLE CREDIT */}

                    <div>

                      <p className="text-sm text-slate-500">

                        Available Credit

                      </p>

                      <p className="mt-1 text-xl font-bold text-green-600">

                        {currency(
                          availableCredit
                        )}

                      </p>

                    </div>

                  </div>

                )}

                {/* CREDIT LIMIT WARNING */}

                {isValidNumber(
                  formData.creditLimit
                ) &&
                  isValidNumber(
                    outstandingBalance
                  ) &&
                  formData.creditLimit <
                    outstandingBalance && (

                  <p className="mt-3 text-sm font-medium text-red-600">

                    Credit limit cannot be less
                    than outstanding balance.

                  </p>

                )}

              </section>

            )}

            {/* STAFF PERMISSION NOTICE */}

            {!isAdmin && (

              <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                <Lock
                  size={20}
                  className="mt-0.5 shrink-0 text-blue-600"
                />

                <div>

                  <h4 className="font-semibold text-blue-900">

                    Restricted Financial Access

                  </h4>

                  <p className="mt-1 text-sm text-blue-700">

                    {isEditing
                      ? "You can update customer details. Payment terms and credit limits can only be managed by an administrator."
                      : "New customers will be created with Immediate payment terms and a zero credit limit."}

                  </p>

                </div>

              </div>

            )}

            {/* NOTES */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>

                <FileText
                  size={21}
                  className="text-slate-600"
                />

                Additional Notes

              </h3>

              <label>

                <span className={labelStyle}>
                  Notes
                </span>

                <textarea
                  rows={4}
                  maxLength={2000}
                  value={formData.notes}
                  onChange={(event) =>
                    handleChange(
                      "notes",

                      event.target.value
                    )
                  }
                  placeholder="Enter additional customer information"
                  className={inputStyle}
                />

              </label>

            </section>

          </fieldset>

          {/* =========================================
              FORM FOOTER
          ========================================= */}

          <footer className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white p-6">

            {/* CANCEL BUTTON */}

            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >

              Cancel

            </button>

            {/* SAVE BUTTON */}

            <button
              type="submit"
              disabled={
                loading ||
                financialDataMissing
              }
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading ? (

                <Loader2
                  size={19}
                  className="animate-spin"
                />

              ) : (

                <Save size={19} />

              )}

              {loading
                ? "Saving..."
                : isEditing
                  ? "Update Customer"
                  : "Save Customer"}

            </button>

          </footer>

        </form>

      </div>

    </div>
  );
}