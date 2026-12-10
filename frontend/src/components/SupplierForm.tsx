import { useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  Save,
  Loader2,
  Truck,
  Building2,
  Phone,
  MapPin,
  Receipt,
  IndianRupee,
  FileText,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import {
  createSupplier,
  updateSupplier,
} from "../services/supplierService";

import type {
  Supplier,
  SupplierFormData,
  SupplierAddress,
  PaymentTerms,
} from "../types/supplier";

/* =========================================
   COMPONENT PROPS
========================================= */

interface SupplierFormProps {
  supplier?: Supplier | null;
  onClose: () => void;
  onSuccess: () => void;
}

/* =========================================
   INITIAL FORM DATA
========================================= */

const initialData: SupplierFormData = {
  name: "",
  supplierCode: "",
  companyName: "",
  contactPerson: "",
  phone: "",
  alternatePhone: "",
  email: "",
  gstin: "",
  panNumber: "",
  address: {
    street: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
  },
  paymentTerms: "Immediate",
  creditLimit: 0,
  notes: "",
  isActive: true,
};

const paymentOptions: PaymentTerms[] = [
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
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelStyle =
  "mb-2 block text-sm font-medium text-slate-700";

const sectionStyle =
  "space-y-4 rounded-2xl border border-slate-200 p-5";

const headingStyle =
  "flex items-center gap-2 font-semibold text-slate-800";

/* =========================================
   SUPPLIER FORM
========================================= */

export default function SupplierForm({
  supplier,
  onClose,
  onSuccess,
}: SupplierFormProps) {
  const isEditing = Boolean(supplier);

  const [loading, setLoading] = useState(false);

  const [formData, setFormData] =
    useState<SupplierFormData>(() =>
      supplier
        ? {
            name: supplier.name,
            supplierCode: supplier.supplierCode,
            companyName: supplier.companyName || "",
            contactPerson: supplier.contactPerson || "",
            phone: supplier.phone,
            alternatePhone: supplier.alternatePhone || "",
            email: supplier.email || "",
            gstin: supplier.gstin || "",
            panNumber: supplier.panNumber || "",
            address: {
              ...initialData.address,
              ...supplier.address,
            },
            paymentTerms: supplier.paymentTerms,
            creditLimit: supplier.creditLimit,
            notes: supplier.notes || "",
            isActive: supplier.isActive,
          }
        : {
            ...initialData,
            address: { ...initialData.address },
          }
    );

  /* =========================================
     HANDLE FORM CHANGES
  ========================================= */

  const handleChange = <
    K extends keyof SupplierFormData
  >(
    field: K,
    value: SupplierFormData[K]
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleAddressChange = (
    field: keyof SupplierAddress,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      address: {
        ...previous.address,
        [field]: value,
      },
    }));
  };

  /* =========================================
     FORM VALIDATION
  ========================================= */

  const validateForm = () => {
    if (!formData.name.trim()) {
      toast.error("Supplier name is required");
      return false;
    }

    if (!formData.supplierCode.trim()) {
      toast.error("Supplier code is required");
      return false;
    }

    const phoneRegex = /^\+?[0-9]{10,15}$/;

    if (!phoneRegex.test(formData.phone.trim())) {
      toast.error("Enter a valid phone number");
      return false;
    }

    if (
      formData.alternatePhone.trim() &&
      !phoneRegex.test(formData.alternatePhone.trim())
    ) {
      toast.error("Enter a valid alternate phone number");
      return false;
    }

    if (
      formData.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        formData.email.trim()
      )
    ) {
      toast.error("Enter a valid email address");
      return false;
    }

    if (
      formData.gstin.trim() &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
        formData.gstin.trim().toUpperCase()
      )
    ) {
      toast.error("Enter a valid GSTIN format");
      return false;
    }

    if (
      formData.panNumber.trim() &&
      !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(
        formData.panNumber.trim().toUpperCase()
      )
    ) {
      toast.error("Enter a valid PAN format");
      return false;
    }

    if (
      formData.address.pincode.trim() &&
      !/^[1-9][0-9]{5}$/.test(
        formData.address.pincode.trim()
      )
    ) {
      toast.error("Enter a valid Indian PIN code");
      return false;
    }

    if (
      !Number.isFinite(formData.creditLimit) ||
      formData.creditLimit < 0
    ) {
      toast.error("Credit limit cannot be negative");
      return false;
    }

    return true;
  };

  /* =========================================
     SUBMIT FORM
  ========================================= */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (loading || !validateForm()) return;

    try {
      setLoading(true);

      const data: SupplierFormData = {
        ...formData,

        name: formData.name.trim(),

        supplierCode: formData.supplierCode
          .trim()
          .toUpperCase(),

        companyName: formData.companyName.trim(),

        contactPerson: formData.contactPerson.trim(),

        phone: formData.phone.trim(),

        alternatePhone:
          formData.alternatePhone.trim(),

        email: formData.email.trim().toLowerCase(),

        gstin: formData.gstin.trim().toUpperCase(),

        panNumber: formData.panNumber
          .trim()
          .toUpperCase(),

        address: {
          street: formData.address.street.trim(),
          city: formData.address.city.trim(),
          state: formData.address.state.trim(),
          pincode: formData.address.pincode.trim(),
          country: formData.address.country.trim(),
        },

        notes: formData.notes.trim(),
      };

      if (supplier) {
        const response = await updateSupplier(
          supplier._id,
          data
        );

        toast.success(
          response.message ||
            "Supplier updated successfully"
        );
      } else {
        const response = await createSupplier(data);

        toast.success(
          response.message ||
            "Supplier created successfully"
        );
      }

      onSuccess();
      onClose();

    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message ||
            "Failed to save supplier"
        );
      } else {
        toast.error("Failed to save supplier");
      }
    } finally {
      setLoading(false);
    }
  };

  /* =========================================
     FORM UI
  ========================================= */

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="supplier-form-title"
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        {/* HEADER */}

        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white p-5">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <Truck size={25} />
            </div>

            <div>
              <h2
                id="supplier-form-title"
                className="text-xl font-bold text-slate-800"
              >
                {isEditing
                  ? "Edit Supplier"
                  : "Add New Supplier"}
              </h2>

              <p className="text-sm text-slate-500">
                Enter supplier and business details
              </p>
            </div>

          </div>

          <button
            type="button"
            aria-label="Close supplier form"
            disabled={loading}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={24} />
          </button>

        </div>

        <form onSubmit={handleSubmit}>

          <div className="space-y-5 p-5">

            {/* COMPANY INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                <Building2
                  size={20}
                  className="text-blue-600"
                />
                Company Information
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div>
                  <label className={labelStyle}>
                    Supplier Name *
                  </label>

                  <input
                    type="text"
                    required
                    maxLength={150}
                    disabled={loading}
                    value={formData.name}
                    onChange={(e) =>
                      handleChange("name", e.target.value)
                    }
                    placeholder="ABC Electronics"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    Supplier Code *
                  </label>

                  <input
                    type="text"
                    required
                    maxLength={30}
                    disabled={loading}
                    value={formData.supplierCode}
                    onChange={(e) =>
                      handleChange(
                        "supplierCode",
                        e.target.value.toUpperCase()
                      )
                    }
                    placeholder="SUP002"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    Company Name
                  </label>

                  <input
                    type="text"
                    maxLength={200}
                    disabled={loading}
                    value={formData.companyName}
                    onChange={(e) =>
                      handleChange(
                        "companyName",
                        e.target.value
                      )
                    }
                    placeholder="Company registered name"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    Contact Person
                  </label>

                  <input
                    type="text"
                    maxLength={100}
                    disabled={loading}
                    value={formData.contactPerson}
                    onChange={(e) =>
                      handleChange(
                        "contactPerson",
                        e.target.value
                      )
                    }
                    placeholder="Contact person name"
                    className={inputStyle}
                  />
                </div>

              </div>

            </section>

            {/* CONTACT INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                <Phone
                  size={20}
                  className="text-green-600"
                />
                Contact Information
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div>
                  <label className={labelStyle}>
                    Phone Number *
                  </label>

                  <input
                    type="tel"
                    required
                    maxLength={16}
                    disabled={loading}
                    value={formData.phone}
                    onChange={(e) =>
                      handleChange("phone", e.target.value)
                    }
                    placeholder="Phone number"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    Alternate Phone
                  </label>

                  <input
                    type="tel"
                    maxLength={16}
                    disabled={loading}
                    value={formData.alternatePhone}
                    onChange={(e) =>
                      handleChange(
                        "alternatePhone",
                        e.target.value
                      )
                    }
                    placeholder="Alternate phone number"
                    className={inputStyle}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelStyle}>
                    Email Address
                  </label>

                  <input
                    type="email"
                    disabled={loading}
                    value={formData.email}
                    onChange={(e) =>
                      handleChange("email", e.target.value)
                    }
                    placeholder="supplier@example.com"
                    className={inputStyle}
                  />
                </div>

              </div>

            </section>

            {/* TAX INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                <Receipt
                  size={20}
                  className="text-purple-600"
                />
                Tax Information
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div>
                  <label className={labelStyle}>
                    GSTIN
                  </label>

                  <input
                    type="text"
                    maxLength={15}
                    disabled={loading}
                    value={formData.gstin}
                    onChange={(e) =>
                      handleChange(
                        "gstin",
                        e.target.value.toUpperCase()
                      )
                    }
                    placeholder="15-character GSTIN"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    PAN Number
                  </label>

                  <input
                    type="text"
                    maxLength={10}
                    disabled={loading}
                    value={formData.panNumber}
                    onChange={(e) =>
                      handleChange(
                        "panNumber",
                        e.target.value.toUpperCase()
                      )
                    }
                    placeholder="10-character PAN"
                    className={inputStyle}
                  />
                </div>

              </div>

            </section>

            {/* ADDRESS INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                <MapPin
                  size={20}
                  className="text-red-500"
                />
                Address Information
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div className="md:col-span-2">

                  <label className={labelStyle}>
                    Street Address
                  </label>

                  <textarea
                    rows={3}
                    maxLength={300}
                    disabled={loading}
                    value={formData.address.street}
                    onChange={(e) =>
                      handleAddressChange(
                        "street",
                        e.target.value
                      )
                    }
                    placeholder="Building, street, area"
                    className={inputStyle}
                  />

                </div>

                <div>
                  <label className={labelStyle}>
                    City
                  </label>

                  <input
                    type="text"
                    disabled={loading}
                    value={formData.address.city}
                    onChange={(e) =>
                      handleAddressChange(
                        "city",
                        e.target.value
                      )
                    }
                    placeholder="Mumbai"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    State
                  </label>

                  <input
                    type="text"
                    disabled={loading}
                    value={formData.address.state}
                    onChange={(e) =>
                      handleAddressChange(
                        "state",
                        e.target.value
                      )
                    }
                    placeholder="Maharashtra"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    PIN Code
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    disabled={loading}
                    value={formData.address.pincode}
                    onChange={(e) =>
                      handleAddressChange(
                        "pincode",
                        e.target.value
                      )
                    }
                    placeholder="400001"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className={labelStyle}>
                    Country
                  </label>

                  <input
                    type="text"
                    disabled={loading}
                    value={formData.address.country}
                    onChange={(e) =>
                      handleAddressChange(
                        "country",
                        e.target.value
                      )
                    }
                    className={inputStyle}
                  />
                </div>

              </div>

            </section>

            {/* PAYMENT INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                <IndianRupee
                  size={20}
                  className="text-amber-600"
                />
                Payment Information
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div>
                  <label className={labelStyle}>
                    Payment Terms
                  </label>

                  <select
                    disabled={loading}
                    value={formData.paymentTerms}
                    onChange={(e) =>
                      handleChange(
                        "paymentTerms",
                        e.target.value as PaymentTerms
                      )
                    }
                    className={inputStyle}
                  >
                    {paymentOptions.map((term) => (
                      <option key={term} value={term}>
                        {term}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelStyle}>
                    Credit Limit (₹)
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={loading}
                    value={formData.creditLimit}
                    onChange={(e) =>
                      handleChange(
                        "creditLimit",
                        Number(e.target.value)
                      )
                    }
                    className={inputStyle}
                  />
                </div>

              </div>

            </section>

            {/* ADDITIONAL INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                <FileText
                  size={20}
                  className="text-cyan-600"
                />
                Additional Information
              </h3>

              <div>
                <label className={labelStyle}>
                  Notes
                </label>

                <textarea
                  rows={4}
                  maxLength={2000}
                  disabled={loading}
                  value={formData.notes}
                  onChange={(e) =>
                    handleChange("notes", e.target.value)
                  }
                  placeholder="Additional supplier information..."
                  className={inputStyle}
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {formData.notes.length}/2000
                </p>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">

                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Supplier Status
                  </p>

                  <p className="text-xs text-slate-500">
                    {formData.isActive
                      ? "Supplier is active"
                      : "Supplier is inactive"}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-label="Supplier active status"
                  aria-checked={formData.isActive}
                  disabled={loading}
                  onClick={() =>
                    handleChange(
                      "isActive",
                      !formData.isActive
                    )
                  }
                  className={`relative h-7 w-12 rounded-full transition ${
                    formData.isActive
                      ? "bg-green-500"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                      formData.isActive
                        ? "left-6"
                        : "left-1"
                    }`}
                  />
                </button>

              </div>

            </section>

          </div>

          {/* FOOTER */}

          <div className="sticky bottom-0 flex flex-wrap justify-end gap-3 border-t border-slate-200 bg-white p-5">

            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-6 py-3 font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {loading ? (
                <Loader2
                  size={20}
                  className="animate-spin"
                />
              ) : (
                <Save size={20} />
              )}

              {loading
                ? "Saving..."
                : isEditing
                  ? "Update Supplier"
                  : "Save Supplier"}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}