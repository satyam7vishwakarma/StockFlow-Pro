import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  Save,
  Loader2,
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  Package,
  AlertTriangle,
  Search,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import {
  createStockMovement,
  getInventoryProducts,
} from "../services/inventoryService";

import {
  getActiveSuppliers,
} from "../services/supplierService";

import type { Product } from "../types/product";

import type {
  ActiveSupplier,
} from "../types/supplier";

import type {
  MovementType,
  MovementReason,
  StockMovementFormData,
} from "../types/inventory";

interface Props {
  product?: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

const movementOptions = [
  {
    value: "STOCK_IN" as const,
    label: "Stock In",
    icon: ArrowDownLeft,
    color: "text-green-600",
    active: "border-green-500 bg-green-50",
  },
  {
    value: "STOCK_OUT" as const,
    label: "Stock Out",
    icon: ArrowUpRight,
    color: "text-red-600",
    active: "border-red-500 bg-red-50",
  },
  {
    value: "ADJUSTMENT" as const,
    label: "Adjustment",
    icon: SlidersHorizontal,
    color: "text-blue-600",
    active: "border-blue-500 bg-blue-50",
  },
];

const reasons: Record<
  MovementType,
  { value: MovementReason; label: string }[]
> = {
  STOCK_IN: [
    { value: "PURCHASE", label: "Purchase" },
    {
      value: "CUSTOMER_RETURN",
      label: "Customer Return",
    },
    {
      value: "OPENING_STOCK",
      label: "Opening Stock",
    },
    { value: "OTHER", label: "Other" },
  ],

  STOCK_OUT: [
    { value: "SALE", label: "Sale" },
    {
      value: "SUPPLIER_RETURN",
      label: "Supplier Return",
    },
    { value: "DAMAGED", label: "Damaged" },
    { value: "EXPIRED", label: "Expired" },
    { value: "LOST", label: "Lost" },
    { value: "OTHER", label: "Other" },
  ],

  ADJUSTMENT: [
    {
      value: "STOCK_CORRECTION",
      label: "Stock Correction",
    },
    { value: "OTHER", label: "Other" },
  ],
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function StockMovementForm({
  product,
  onClose,
  onSuccess,
}: Props) {
  const [movementType, setMovementType] =
    useState<MovementType>("STOCK_IN");

  const [reason, setReason] =
    useState<MovementReason>("PURCHASE");

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(product || null);

  const [products, setProducts] =
    useState<Product[]>([]);

  const [suppliers, setSuppliers] =
    useState<ActiveSupplier[]>([]);

  const [search, setSearch] = useState("");

  const [quantity, setQuantity] = useState("");

  const [adjustedStock, setAdjustedStock] =
    useState("");

  const [supplierId, setSupplierId] =
    useState("");

  const [referenceNumber, setReferenceNumber] =
    useState("");

  const [notes, setNotes] = useState("");

  const [loadingProducts, setLoadingProducts] =
    useState(true);

  const [loadingSuppliers, setLoadingSuppliers] =
    useState(true);

  const [productError, setProductError] =
    useState("");

  const [supplierError, setSupplierError] =
    useState("");

  const [saving, setSaving] = useState(false);

  // Load products with search
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setLoadingProducts(true);
        setProductError("");

        const response = await getInventoryProducts({
          search: search.trim() || undefined,
          page: 1,
          limit: 50,
        });

        if (!cancelled) {
          setProducts(response.products);
        }
      } catch {
        if (!cancelled) {
          setProductError(
            "Unable to load products. Try searching again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingProducts(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  // Load active suppliers
  useEffect(() => {
    let cancelled = false;

    const loadSuppliers = async () => {
      try {
        const response = await getActiveSuppliers();

        if (!cancelled) {
          setSuppliers(response.suppliers);
        }
      } catch {
        if (!cancelled) {
          setSupplierError(
            "Unable to load suppliers."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingSuppliers(false);
        }
      }
    };

    loadSuppliers();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentStock = selectedProduct?.stock ?? 0;

  const quantityValue = Number(quantity);

  const adjustmentValue = Number(adjustedStock);

  const wholeNumberUnit = [
    "pcs",
    "box",
    "pack",
  ].includes(selectedProduct?.unit || "");

  const step = wholeNumberUnit ? 1 : 0.001;

  const newStock = Number(
    (
      movementType === "STOCK_IN"
        ? currentStock + quantityValue
        : movementType === "STOCK_OUT"
        ? currentStock - quantityValue
        : adjustedStock === ""
        ? currentStock
        : adjustmentValue
    ).toFixed(3)
  );

  const stockChange = Number(
    (newStock - currentStock).toFixed(3)
  );

  const handleMovementChange = (
    type: MovementType
  ) => {
    setMovementType(type);
    setReason(reasons[type][0].value);
    setQuantity("");
    setAdjustedStock("");
    setSupplierId("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (saving) return;

    if (!selectedProduct) {
      toast.error("Please select a product");
      return;
    }

    const isAdjustment =
      movementType === "ADJUSTMENT";

    const rawValue = isAdjustment
      ? adjustedStock
      : quantity;

    const value = Number(rawValue);

    if (
      rawValue.trim() === "" ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > 1000000000
    ) {
      toast.error("Enter a valid stock quantity");
      return;
    }

    if (!isAdjustment && value < 0.001) {
      toast.error("Quantity must be greater than zero");
      return;
    }

    if (
      Math.abs(value - Number(value.toFixed(3))) >
      0.0000001
    ) {
      toast.error("Maximum 3 decimal places allowed");
      return;
    }

    if (
      wholeNumberUnit &&
      !Number.isInteger(value)
    ) {
      toast.error("Please enter a whole number");
      return;
    }

    if (newStock < 0) {
      toast.error("Insufficient stock available");
      return;
    }

    if (newStock > 1000000000) {
      toast.error("Maximum stock limit exceeded");
      return;
    }

    if (stockChange === 0) {
      toast.error("Stock quantity has not changed");
      return;
    }

    const data: StockMovementFormData = {
      productId: selectedProduct._id,
      movementType,
      reason,
      referenceNumber: referenceNumber.trim(),
      notes: notes.trim(),
    };

    if (supplierId) {
      data.supplierId = supplierId;
    }

    if (isAdjustment) {
      data.adjustedStock = value;
    } else {
      data.quantity = value;
    }

    try {
      setSaving(true);

      const response =
        await createStockMovement(data);

      toast.success(
        response.message ||
          "Stock updated successfully"
      );

      onSuccess();
      onClose();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message ||
            "Unable to update stock"
        );
      } else {
        toast.error("Something went wrong");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
              <Package size={24} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                New Stock Movement
              </h2>

              <p className="text-sm text-slate-500">
                Manage your inventory stock
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >

          <div className="flex-1 overflow-y-auto p-6">

            <fieldset
              disabled={saving}
              className="space-y-6"
            >

              {/* Movement Type */}
              <section>

                <label className="mb-3 block text-sm font-semibold text-slate-700">
                  Movement Type
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                  {movementOptions.map((option) => {
                    const Icon = option.icon;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          handleMovementChange(
                            option.value
                          )
                        }
                        className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition ${
                          movementType === option.value
                            ? option.active
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <Icon
                          size={28}
                          className={option.color}
                        />

                        <span className="text-sm font-semibold text-slate-700">
                          {option.label}
                        </span>
                      </button>
                    );
                  })}

                </div>

              </section>

              {/* Product Selection */}
              <section className="space-y-3">

                <label className="block text-sm font-semibold text-slate-700">
                  Select Product *
                </label>

                <div className="relative">

                  <Search
                    size={18}
                    className="absolute left-3 top-3.5 text-slate-400"
                  />

                  <input
                    type="text"
                    placeholder="Search product name or SKU..."
                    value={search}
                    onChange={(e) =>
                      setSearch(e.target.value)
                    }
                    className={`${inputClass} pl-10`}
                  />

                </div>

                {productError && (
                  <p className="text-sm text-red-600">
                    {productError}
                  </p>
                )}

                <select
                  required
                  value={selectedProduct?._id || ""}
                  onChange={(e) => {
                    const found = products.find(
                      (p) => p._id === e.target.value
                    );

                    setSelectedProduct(found || null);
                  }}
                  className={inputClass}
                >

                  <option value="">
                    {loadingProducts
                      ? "Loading products..."
                      : "Choose a product"}
                  </option>

                  {selectedProduct &&
                    !products.some(
                      (p) =>
                        p._id === selectedProduct._id
                    ) && (
                      <option value={selectedProduct._id}>
                        {selectedProduct.name} -{" "}
                        {selectedProduct.sku}
                      </option>
                    )}

                  {products.map((item) => (
                    <option
                      key={item._id}
                      value={item._id}
                    >
                      {item.name} - {item.sku}
                      {" | Stock: "}
                      {item.stock} {item.unit}
                    </option>
                  ))}

                </select>

                {selectedProduct && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">

                    <h3 className="font-semibold text-blue-900">
                      {selectedProduct.name}
                    </h3>

                    <p className="mt-1 text-sm text-blue-700">
                      SKU: {selectedProduct.sku}
                    </p>

                    <p className="mt-1 text-sm text-blue-700">
                      Current Stock:{" "}
                      <strong>
                        {selectedProduct.stock}{" "}
                        {selectedProduct.unit}
                      </strong>
                    </p>

                  </div>
                )}

              </section>

              {/* Reason and Quantity */}
              <div className="grid gap-4 sm:grid-cols-2">

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Reason *
                  </label>

                  <select
                    value={reason}
                    onChange={(e) =>
                      setReason(
                        e.target.value as MovementReason
                      )
                    }
                    className={inputClass}
                  >
                    {reasons[movementType].map(
                      (item) => (
                        <option
                          key={item.value}
                          value={item.value}
                        >
                          {item.label}
                        </option>
                      )
                    )}
                  </select>

                </div>

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {movementType === "ADJUSTMENT"
                      ? "Adjusted Stock *"
                      : "Quantity *"}
                  </label>

                  <input
                    type="number"
                    required
                    min={
                      movementType === "ADJUSTMENT"
                        ? 0
                        : step
                    }
                    max={1000000000}
                    step={step}
                    value={
                      movementType === "ADJUSTMENT"
                        ? adjustedStock
                        : quantity
                    }
                    onChange={(e) => {
                      if (
                        movementType === "ADJUSTMENT"
                      ) {
                        setAdjustedStock(e.target.value);
                      } else {
                        setQuantity(e.target.value);
                      }
                    }}
                    placeholder="Enter quantity"
                    className={inputClass}
                  />

                </div>

              </div>

              {/* Stock Preview */}
              {selectedProduct && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">

                  <h3 className="mb-4 text-sm font-semibold text-slate-700">
                    Stock Preview
                  </h3>

                  <div className="grid grid-cols-3 gap-3 text-center">

                    <div>

                      <p className="text-xs text-slate-500">
                        Current Stock
                      </p>

                      <p className="mt-1 text-2xl font-bold text-slate-800">
                        {currentStock}
                      </p>

                    </div>

                    <div>

                      <p className="text-xs text-slate-500">
                        Stock Change
                      </p>

                      <p
                        className={`mt-1 text-2xl font-bold ${
                          stockChange < 0
                            ? "text-red-600"
                            : "text-green-600"
                        }`}
                      >
                        {stockChange > 0 ? "+" : ""}
                        {stockChange}
                      </p>

                    </div>

                    <div>

                      <p className="text-xs text-slate-500">
                        New Stock
                      </p>

                      <p
                        className={`mt-1 text-2xl font-bold ${
                          newStock < 0
                            ? "text-red-600"
                            : "text-blue-600"
                        }`}
                      >
                        {newStock}
                      </p>

                    </div>

                  </div>

                  {newStock < 0 && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-100 p-3 text-sm text-red-700">

                      <AlertTriangle size={18} />

                      Insufficient stock available.

                    </div>
                  )}

                  {newStock >= 0 &&
                    newStock <= selectedProduct.minStock && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-700">

                        <AlertTriangle size={18} />

                        Product will be at or below minimum stock.

                      </div>
                    )}

                </div>
              )}

              {/* Supplier and Reference */}
              <div className="grid gap-4 sm:grid-cols-2">

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Supplier (Optional)
                  </label>

                  <select
                    value={supplierId}
                    disabled={loadingSuppliers}
                    onChange={(e) =>
                      setSupplierId(e.target.value)
                    }
                    className={inputClass}
                  >

                    <option value="">
                      {loadingSuppliers
                        ? "Loading suppliers..."
                        : "No supplier"}
                    </option>

                    {suppliers.map((supplier) => (
                      <option
                        key={supplier._id}
                        value={supplier._id}
                      >
                        {supplier.name} -{" "}
                        {supplier.supplierCode}
                      </option>
                    ))}

                  </select>

                  {supplierError && (
                    <p className="mt-1 text-xs text-amber-600">
                      {supplierError} Supplier is optional.
                    </p>
                  )}

                </div>

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Reference Number
                  </label>

                  <input
                    type="text"
                    maxLength={100}
                    value={referenceNumber}
                    onChange={(e) =>
                      setReferenceNumber(e.target.value)
                    }
                    placeholder="Invoice / Purchase number"
                    className={inputClass}
                  />

                </div>

              </div>

              {/* Notes */}
              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Notes
                </label>

                <textarea
                  rows={3}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) =>
                    setNotes(e.target.value)
                  }
                  placeholder="Enter additional details..."
                  className={inputClass}
                />

              </div>

            </fieldset>

          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-slate-200 bg-white px-6 py-4">

            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                !selectedProduct ||
                newStock < 0
              }
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {saving ? (
                <Loader2
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Save size={18} />
              )}

              {saving
                ? "Updating..."
                : "Save Stock Movement"}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}