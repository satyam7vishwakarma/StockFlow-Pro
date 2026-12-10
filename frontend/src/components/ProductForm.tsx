import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Loader2,
  RefreshCw,
  Save,
  X,
  Lock,
  Info,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import { getCategories } from "../services/categoryService";
import { getActiveSuppliers } from "../services/supplierService";

import {
  createProduct,
  updateProduct,
} from "../services/productService";

import type { Category } from "../types/category";
import type {
  Product,
  ProductFormData,
} from "../types/product";
import type { ActiveSupplier } from "../types/supplier";

/* =========================================
   COMPONENT PROPS
========================================= */

interface ProductFormProps {
  product?: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

/* =========================================
   INITIAL DATA
========================================= */

const initialData: ProductFormData = {
  name: "",
  sku: "",
  barcode: "",
  category: "",
  description: "",
  purchasePrice: 0,
  sellingPrice: 0,
  stock: 0,
  minStock: 10,
  unit: "pcs",
  gstRate: 0,
  hsnCode: "",
  supplier: "",
  image: "",
};

const units = [
  "pcs",
  "kg",
  "gram",
  "liter",
  "ml",
  "box",
  "pack",
  "meter",
];

/* =========================================
   COMMON STYLES
========================================= */

const inputStyle =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 " +
  "text-slate-800 outline-none focus:border-blue-500 focus:ring-2 " +
  "focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

const labelStyle =
  "mb-2 block text-sm font-medium text-slate-700";

const sectionStyle =
  "border-t border-slate-200 pt-6";

const headingStyle =
  "mb-4 text-lg font-semibold text-slate-800";

const refreshStyle =
  "rounded-xl border border-slate-300 p-3 text-slate-600 " +
  "hover:bg-slate-100 disabled:opacity-50";

/* =========================================
   PRODUCT FORM
========================================= */

export default function ProductForm({
  product,
  onClose,
  onSuccess,
}: ProductFormProps) {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const isEditing = Boolean(product);

  const missingPurchasePrice =
    Boolean(product) &&
    (
      typeof product?.purchasePrice !== "number" ||
      !Number.isFinite(product.purchasePrice)
    );

  const [saving, setSaving] = useState(false);

  const [formData, setFormData] =
    useState<ProductFormData>(() => {
      if (!product) {
        return { ...initialData };
      }

      return {
        name: product.name,
        sku: product.sku,
        barcode: product.barcode ?? "",
        category: product.category ?? "",
        description: product.description ?? "",
        purchasePrice: product.purchasePrice ?? 0,
        sellingPrice: product.sellingPrice,
        stock: product.stock,
        minStock: product.minStock,
        unit: product.unit,
        gstRate: product.gstRate,
        hsnCode: product.hsnCode ?? "",
        supplier: product.supplier ?? "",
        image: product.image ?? "",
      };
    });

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [categoryLoading, setCategoryLoading] =
    useState(true);

  const [categoryError, setCategoryError] =
    useState(false);

  const [categoryRefresh, setCategoryRefresh] =
    useState(0);

  const [suppliers, setSuppliers] =
    useState<ActiveSupplier[]>([]);

  const [supplierLoading, setSupplierLoading] =
    useState(true);

  const [supplierError, setSupplierError] =
    useState(false);

  const [supplierRefresh, setSupplierRefresh] =
    useState(0);

  /* =========================================
     LOAD CATEGORIES
  ========================================= */

  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;

    async function loadCategories() {
      setCategoryLoading(true);
      setCategoryError(false);

      try {
        const response = await getCategories();

        if (!cancelled) {
          setCategories(
            response.categories.filter(
              (item) => item.isActive
            )
          );
        }
      } catch {
        if (!cancelled) {
          setCategoryError(true);
        }
      } finally {
        if (!cancelled) {
          setCategoryLoading(false);
        }
      }
    }

    void loadCategories();

    return () => {
      cancelled = true;
    };
  }, [categoryRefresh, isAdmin]);

  /* =========================================
     LOAD SUPPLIERS
  ========================================= */

  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;

    async function loadSuppliers() {
      setSupplierLoading(true);
      setSupplierError(false);

      try {
        const response = await getActiveSuppliers();

        if (!cancelled) {
          setSuppliers(response.suppliers);
        }
      } catch {
        if (!cancelled) {
          setSupplierError(true);
        }
      } finally {
        if (!cancelled) {
          setSupplierLoading(false);
        }
      }
    }

    void loadSuppliers();

    return () => {
      cancelled = true;
    };
  }, [supplierRefresh, isAdmin]);

  /* =========================================
     FORM FIELD HANDLER
  ========================================= */

  function changeField<K extends keyof ProductFormData>(
    field: K,
    value: ProductFormData[K]
  ) {
    if (!isAdmin || missingPurchasePrice) {
      return;
    }

    if (
      isEditing &&
      ["stock", "sku", "unit"].includes(field)
    ) {
      return;
    }

    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  const categoryIsActive = categories.some(
    (item) => item.name === formData.category
  );

  const supplierIsListed = suppliers.some(
    (item) => item.name === formData.supplier
  );

  const keepingSavedSupplier =
    Boolean(product?.supplier) &&
    formData.supplier === product?.supplier;

  const supplierNeedsCheck =
    Boolean(formData.supplier) &&
    !keepingSavedSupplier;

  const supplierSelectionBlocked =
    supplierNeedsCheck &&
    (
      supplierLoading ||
      supplierError ||
      !supplierIsListed
    );

  const profit =
    formData.sellingPrice - formData.purchasePrice;

  const wholeNumberUnit = [
    "pcs",
    "box",
    "pack",
  ].includes(formData.unit);

  const stockStep = wholeNumberUnit ? 1 : 0.001;

  /* =========================================
     FORM SUBMISSION
  ========================================= */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    if (!isAdmin) {
      toast.error(
        "Only administrators can manage products"
      );
      return;
    }

    if (missingPurchasePrice) {
      toast.error(
        "Purchase price is unavailable. Refresh the product list."
      );
      return;
    }

    if (
      !formData.name.trim() ||
      !formData.sku.trim()
    ) {
      toast.error("Enter a product name and SKU");
      return;
    }

    if (formData.sku.trim().length > 95) {
      toast.error(
        "SKU cannot exceed 95 characters"
      );
      return;
    }

    if (
      categoryLoading ||
      categoryError ||
      !categoryIsActive
    ) {
      toast.error("Select an active category");
      return;
    }

    if (supplierSelectionBlocked) {
      toast.error(
        "Refresh the supplier list or choose No supplier"
      );
      return;
    }

    const numbers = [
      formData.purchasePrice,
      formData.sellingPrice,
      formData.minStock,
      formData.gstRate,
    ];

    if (
      numbers.some(
        (value) =>
          !Number.isFinite(value) || value < 0
      ) ||
      formData.gstRate > 100
    ) {
      toast.error(
        "Check prices, minimum stock and GST rate"
      );
      return;
    }

    /* Validate opening stock */

    if (!isEditing) {
      if (
        !Number.isFinite(formData.stock) ||
        formData.stock < 0 ||
        formData.stock > 1000000000
      ) {
        toast.error("Enter a valid opening stock");
        return;
      }

      if (
        Math.abs(
          formData.stock -
          Number(formData.stock.toFixed(3))
        ) >= 0.0000001
      ) {
        toast.error(
          "Maximum 3 decimal places allowed"
        );
        return;
      }

      if (
        wholeNumberUnit &&
        !Number.isInteger(formData.stock)
      ) {
        toast.error(
          "Opening stock must be a whole number"
        );
        return;
      }
    }

    const data: ProductFormData = {
      ...formData,
      name: formData.name.trim(),
      sku: formData.sku.trim().toUpperCase(),
      barcode: formData.barcode.trim(),
      category: formData.category.trim(),
      description: formData.description.trim(),
      hsnCode: formData.hsnCode.trim(),
      supplier: formData.supplier.trim(),
    };

    setSaving(true);

    try {
      if (product) {
        const updateData: Partial<ProductFormData> = {
          ...data,
        };

        /* Protected fields */

        delete updateData.stock;
        delete updateData.sku;
        delete updateData.unit;

        await updateProduct(
          product._id,
          updateData
        );

        toast.success(
          "Product updated successfully"
        );
      } else {
        await createProduct(data);

        toast.success(
          "Product added successfully"
        );
      }

      onSuccess();
      onClose();
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Failed to save product"
      );
    } finally {
      setSaving(false);
    }
  }

  /* =========================================
     ADMIN ACCESS PROTECTION
  ========================================= */

  if (!isAdmin || missingPurchasePrice) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-access-title"
          className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        >

          <div className="mb-4 flex items-center gap-3">

            <div className="rounded-xl bg-red-100 p-3 text-red-600">
              <Lock size={24} />
            </div>

            <h2
              id="product-access-title"
              className="text-xl font-bold text-slate-900"
            >
              {!isAdmin
                ? "Access Restricted"
                : "Product Data Unavailable"}
            </h2>

          </div>

          <p className="text-sm text-slate-600">
            {!isAdmin
              ? "Only administrators can create or edit products."
              : "Purchase price is missing. Close this form and refresh the product list before editing."}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white hover:bg-slate-800"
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
        aria-labelledby="product-form-title"
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        {/* HEADER */}

        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-6">

          <div>
            <h2
              id="product-form-title"
              className="text-2xl font-bold text-slate-900"
            >
              {isEditing
                ? "Edit Product"
                : "Add New Product"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Enter product and inventory details
            </p>
          </div>

          <button
            type="button"
            aria-label="Close product form"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={24} />
          </button>

        </header>

        <form onSubmit={handleSubmit}>

          <fieldset
            disabled={saving}
            className="min-w-0 space-y-6 p-6"
          >

            {/* BASIC INFORMATION */}

            <section>

              <h3 className={headingStyle}>
                Basic Information
              </h3>

              <div className="grid gap-4 md:grid-cols-2">

                <label>

                  <span className={labelStyle}>
                    Product Name *
                  </span>

                  <input
                    required
                    maxLength={200}
                    value={formData.name}
                    onChange={(e) =>
                      changeField("name", e.target.value)
                    }
                    placeholder="Enter product name"
                    className={inputStyle}
                  />

                </label>

                {/* SKU */}

                <label>

                  <span className={`${labelStyle} flex items-center gap-2`}>

                    SKU *

                    {isEditing && (
                      <Lock
                        size={14}
                        className="text-slate-400"
                      />
                    )}

                  </span>

                  <input
                    required
                    maxLength={95}
                    disabled={isEditing}
                    value={formData.sku}
                    onChange={(e) =>
                      changeField(
                        "sku",
                        e.target.value.toUpperCase()
                      )
                    }
                    placeholder="Example: PRD001"
                    className={inputStyle}
                  />

                  {isEditing && (
                    <p className="mt-1 text-xs text-slate-500">
                      SKU cannot be changed after creation.
                    </p>
                  )}

                </label>

                {/* BARCODE */}

                <label>

                  <span className={labelStyle}>
                    Barcode
                  </span>

                  <input
                    value={formData.barcode}
                    onChange={(e) =>
                      changeField(
                        "barcode",
                        e.target.value
                      )
                    }
                    placeholder="Enter barcode"
                    className={inputStyle}
                  />

                </label>

                {/* CATEGORY */}

                <div>

                  <label
                    htmlFor="product-category"
                    className={labelStyle}
                  >
                    Category *
                  </label>

                  <div className="flex items-center gap-2">

                    <select
                      id="product-category"
                      required
                      value={formData.category}
                      disabled={
                        categoryLoading ||
                        categoryError ||
                        categories.length === 0
                      }
                      onChange={(e) =>
                        changeField(
                          "category",
                          e.target.value
                        )
                      }
                      className={inputStyle}
                    >

                      <option value="">
                        Select category
                      </option>

                      {formData.category &&
                        !categoryIsActive && (
                          <option
                            value={formData.category}
                            disabled
                          >
                            {formData.category}
                            {" (current selection)"}
                          </option>
                        )}

                      {categories.map((item) => (
                        <option
                          key={item._id}
                          value={item.name}
                        >
                          {item.name}
                        </option>
                      ))}

                    </select>

                    <button
                      type="button"
                      aria-label="Refresh categories"
                      title="Refresh categories"
                      disabled={categoryLoading}
                      onClick={() =>
                        setCategoryRefresh(
                          (value) => value + 1
                        )
                      }
                      className={refreshStyle}
                    >

                      <RefreshCw
                        size={18}
                        className={
                          categoryLoading
                            ? "animate-spin"
                            : ""
                        }
                      />

                    </button>

                  </div>

                  <div
                    role="status"
                    className="mt-1 text-xs text-slate-600"
                  >

                    {categoryLoading &&
                      "Loading categories..."}

                    {categoryError &&
                      "Could not load categories. Click refresh to retry."}

                    {!categoryLoading &&
                      !categoryError &&
                      categories.length === 0 &&
                      "Create an active category first."}

                    {!categoryLoading &&
                      !categoryError &&
                      categories.length > 0 &&
                      formData.category &&
                      !categoryIsActive &&
                      "Select an active category to save."}

                  </div>

                </div>

                {/* DESCRIPTION */}

                <label className="md:col-span-2">

                  <span className={labelStyle}>
                    Description
                  </span>

                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={formData.description}
                    onChange={(e) =>
                      changeField(
                        "description",
                        e.target.value
                      )
                    }
                    placeholder="Enter product description"
                    className={inputStyle}
                  />

                </label>

              </div>

            </section>

            {/* PRICING INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                Pricing Information
              </h3>

              <div className="grid gap-4 md:grid-cols-2">

                <label>

                  <span className={labelStyle}>
                    Purchase Price (₹) *
                  </span>

                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.purchasePrice}
                    onChange={(e) =>
                      changeField(
                        "purchasePrice",
                        Number(e.target.value)
                      )
                    }
                    className={inputStyle}
                  />

                </label>

                <label>

                  <span className={labelStyle}>
                    Selling Price (₹) *
                  </span>

                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.sellingPrice}
                    onChange={(e) =>
                      changeField(
                        "sellingPrice",
                        Number(e.target.value)
                      )
                    }
                    className={inputStyle}
                  />

                </label>

              </div>

              {/* PROFIT PREVIEW */}

              <div className="mt-4 rounded-xl bg-slate-100 p-4">

                <p className="text-sm text-slate-600">
                  Estimated Profit Per Unit
                </p>

                <p
                  className={`mt-1 text-2xl font-bold ${
                    profit >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  ₹{profit.toFixed(2)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Before tax and other expenses
                </p>

              </div>

            </section>

            {/* INVENTORY INFORMATION */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                Inventory Information
              </h3>

              {isEditing ? (

                <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                  <Lock
                    size={22}
                    className="mt-0.5 shrink-0 text-blue-600"
                  />

                  <div>

                    <h4 className="font-semibold text-blue-900">
                      Stock Editing Restricted
                    </h4>

                    <p className="mt-1 text-sm text-blue-700">
                      Use Inventory Management to perform
                      Stock In, Stock Out or Stock Adjustment.
                      SKU and unit cannot be changed after
                      product creation.
                    </p>

                  </div>

                </div>

              ) : (

                <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">

                  <Info
                    size={22}
                    className="mt-0.5 shrink-0 text-green-600"
                  />

                  <div>

                    <h4 className="font-semibold text-green-900">
                      Opening Stock
                    </h4>

                    <p className="mt-1 text-sm text-green-700">
                      Positive opening stock will automatically
                      create a stock movement record.
                    </p>

                  </div>

                </div>

              )}

              <div className="grid gap-4 md:grid-cols-3">

                {/* STOCK */}

                <label>

                  <span className={`${labelStyle} flex items-center gap-2`}>

                    {isEditing
                      ? "Current Stock"
                      : "Opening Stock *"}

                    {isEditing && (
                      <Lock
                        size={14}
                        className="text-slate-400"
                      />
                    )}

                  </span>

                  <input
                    type="number"
                    required
                    min="0"
                    max={1000000000}
                    step={stockStep}
                    disabled={isEditing}
                    value={formData.stock}
                    onChange={(e) =>
                      changeField(
                        "stock",
                        Number(e.target.value)
                      )
                    }
                    className={inputStyle}
                  />

                  {isEditing && (
                    <p className="mt-1 text-xs text-slate-500">
                      Manage stock from Inventory.
                    </p>
                  )}

                </label>

                {/* MINIMUM STOCK */}

                <label>

                  <span className={labelStyle}>
                    Minimum Stock
                  </span>

                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formData.minStock}
                    onChange={(e) =>
                      changeField(
                        "minStock",
                        Number(e.target.value)
                      )
                    }
                    className={inputStyle}
                  />

                </label>

                {/* UNIT */}

                <label>

                  <span className={`${labelStyle} flex items-center gap-2`}>

                    Unit

                    {isEditing && (
                      <Lock
                        size={14}
                        className="text-slate-400"
                      />
                    )}

                  </span>

                  <select
                    disabled={isEditing}
                    value={formData.unit}
                    onChange={(e) =>
                      changeField(
                        "unit",
                        e.target.value
                      )
                    }
                    className={inputStyle}
                  >

                    {units.map((unit) => (
                      <option
                        key={unit}
                        value={unit}
                      >
                        {unit}
                      </option>
                    ))}

                  </select>

                </label>

              </div>

            </section>

            {/* TAX AND SUPPLIER */}

            <section className={sectionStyle}>

              <h3 className={headingStyle}>
                Tax &amp; Supplier Information
              </h3>

              <div className="grid gap-4 md:grid-cols-2">

                {/* GST */}

                <label>

                  <span className={labelStyle}>
                    GST Rate (%)
                  </span>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={formData.gstRate}
                    onChange={(e) =>
                      changeField(
                        "gstRate",
                        Number(e.target.value)
                      )
                    }
                    className={inputStyle}
                  />

                </label>

                {/* HSN */}

                <label>

                  <span className={labelStyle}>
                    HSN Code
                  </span>

                  <input
                    value={formData.hsnCode}
                    onChange={(e) =>
                      changeField(
                        "hsnCode",
                        e.target.value
                      )
                    }
                    placeholder="Enter HSN code"
                    className={inputStyle}
                  />

                </label>

                {/* SUPPLIER */}

                <div className="md:col-span-2">

                  <label
                    htmlFor="product-supplier"
                    className={labelStyle}
                  >
                    Supplier (optional)
                  </label>

                  <div className="flex items-center gap-2">

                    <select
                      id="product-supplier"
                      value={formData.supplier}
                      onChange={(e) =>
                        changeField(
                          "supplier",
                          e.target.value
                        )
                      }
                      className={inputStyle}
                    >

                      <option value="">
                        No supplier
                      </option>

                      {formData.supplier &&
                        !supplierIsListed && (
                          <option
                            value={formData.supplier}
                            disabled
                          >
                            {formData.supplier}
                            {" (current selection)"}
                          </option>
                        )}

                      {suppliers.map((item) => (
                        <option
                          key={item._id}
                          value={item.name}
                          disabled={
                            supplierLoading ||
                            supplierError
                          }
                        >
                          {item.name}
                          {" ("}
                          {item.supplierCode}
                          {")"}
                        </option>
                      ))}

                    </select>

                    <button
                      type="button"
                      aria-label="Refresh suppliers"
                      title="Refresh suppliers"
                      disabled={supplierLoading}
                      onClick={() =>
                        setSupplierRefresh(
                          (value) => value + 1
                        )
                      }
                      className={refreshStyle}
                    >

                      <RefreshCw
                        size={18}
                        className={
                          supplierLoading
                            ? "animate-spin"
                            : ""
                        }
                      />

                    </button>

                  </div>

                  <div
                    role="status"
                    className="mt-1 text-xs text-slate-600"
                  >

                    {supplierLoading &&
                      "Loading suppliers..."}

                    {supplierError &&
                      "Could not load suppliers. Click refresh or choose No supplier."}

                    {!supplierLoading &&
                      !supplierError &&
                      suppliers.length === 0 &&
                      "No active suppliers available. Supplier is optional."}

                    {!supplierLoading &&
                      !supplierError &&
                      keepingSavedSupplier &&
                      !supplierIsListed &&
                      "This product's saved supplier is no longer active. You can keep or change it."}

                    {!supplierLoading &&
                      !supplierError &&
                      supplierSelectionBlocked &&
                      "Choose another supplier or No supplier."}

                  </div>

                </div>

              </div>

            </section>

          </fieldset>

          {/* FOOTER */}

          <footer className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white p-6">

            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                !isAdmin ||
                missingPurchasePrice ||
                categoryLoading ||
                categoryError ||
                !categoryIsActive ||
                supplierSelectionBlocked
              }
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {saving ? (
                <Loader2
                  size={19}
                  className="animate-spin"
                />
              ) : (
                <Save size={19} />
              )}

              {saving
                ? "Saving..."
                : isEditing
                  ? "Update Product"
                  : "Save Product"}

            </button>

          </footer>

        </form>

      </div>

    </div>
  );
}