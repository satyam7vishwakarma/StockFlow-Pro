import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  Plus,
  Trash2,
  Search,
  Receipt,
  Loader2,
  ShoppingCart,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import { getProducts } from "../services/productService";
import { getActiveCustomers } from "../services/customerService";

import {
  createInvoice,
  getBusinessInfo,
} from "../services/invoiceService";

import type { Product } from "../types/product";
import type { ActiveCustomer } from "../types/customer";

import type {
  Invoice,
  PaymentMethod,
  BusinessInfo,
} from "../types/invoice";

interface Props {
  onClose: () => void;
  onSuccess: (invoice: Invoice) => void;
}

interface CartItem {
  product: Product;
  quantity: number;
  discount: number;
}

const money = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(value);

const inputStyle =
  "w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500";

const states = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export default function InvoiceForm({
  onClose,
  onSuccess,
}: Props) {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [products, setProducts] =
    useState<Product[]>([]);

  const [customers, setCustomers] =
    useState<ActiveCustomer[]>([]);

  const [business, setBusiness] =
    useState<BusinessInfo | null>(null);

  const [cart, setCart] =
    useState<CartItem[]>([]);

  const [search, setSearch] = useState("");

  const [customerId, setCustomerId] =
    useState("");

  const [placeOfSupply, setPlaceOfSupply] =
    useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("CASH");

  const [paidAmount, setPaidAmount] =
    useState(0);

  const [paymentReference, setPaymentReference] =
    useState("");

  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);

  /* =========================================
     LOAD BUSINESS AND CUSTOMERS
  ========================================= */

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [customerResult, businessResult] =
          await Promise.all([
            getActiveCustomers(),
            getBusinessInfo(),
          ]);

        if (!active) return;

        setCustomers(customerResult.customers);

        setBusiness(businessResult.business);

        setPlaceOfSupply(
          businessResult.business.state
        );
      } catch {
        if (active) {
          toast.error(
            "Failed to load billing information"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  /* =========================================
     SEARCH PRODUCTS
  ========================================= */

  useEffect(() => {
    let active = true;

    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        const result = await getProducts({
          search: search.trim(),
          page: 1,
          limit: 100,
        });

        if (active) {
          setProducts(result.products);
        }
      } catch {
        if (active) {
          setProducts([]);
          toast.error("Failed to load products");
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  /* =========================================
     CART MANAGEMENT
  ========================================= */

  const wholeUnit = (unit: string) =>
    ["pcs", "box", "pack"].includes(unit);

  const addProduct = (product: Product) => {
    if (saving) return;

    const existing = cart.find(
      (item) => item.product._id === product._id
    );

    if (existing) {
      toast.error("Product is already in the cart");
      return;
    }

    const quantity = wholeUnit(product.unit)
      ? 1
      : Math.min(1, product.stock);

    if (
      quantity <= 0 ||
      quantity > product.stock
    ) {
      toast.error("Insufficient stock");
      return;
    }

    if (cart.length >= 200) {
      toast.error("Maximum 200 products allowed");
      return;
    }

    setCart((previous) => [
      ...previous,
      {
        product,
        quantity,
        discount: 0,
      },
    ]);
  };

  const updateItem = (
    id: string,
    field: "quantity" | "discount",
    value: number
  ) => {
    if (saving) return;

    if (field === "discount" && !isAdmin) {
      return;
    }

    setCart((previous) =>
      previous.map((item) =>
        item.product._id === id
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  };

  const removeItem = (id: string) => {
    setCart((previous) =>
      previous.filter(
        (item) => item.product._id !== id
      )
    );
  };

  /* =========================================
     GST CALCULATION PREVIEW
  ========================================= */

  const intraState =
    business?.state.trim().toLowerCase() ===
    placeOfSupply.trim().toLowerCase();

  const calculated = cart.map((item) => {
    const subtotal = money(
      item.quantity * item.product.sellingPrice
    );

    const taxable = money(
      Math.max(0, subtotal - money(item.discount))
    );

    const gst = money(
      taxable * item.product.gstRate / 100
    );

    const cgst = intraState
      ? money(gst / 2)
      : 0;

    const sgst = intraState
      ? money(gst - cgst)
      : 0;

    return {
      subtotal,
      discount: money(item.discount),
      taxable,
      cgst,
      sgst,
      igst: intraState ? 0 : gst,
      gst,
      total: money(taxable + gst),
    };
  });

  const totals = calculated.reduce(
    (result, item) => ({
      subtotal: money(result.subtotal + item.subtotal),
      discount: money(result.discount + item.discount),
      taxable: money(result.taxable + item.taxable),
      cgst: money(result.cgst + item.cgst),
      sgst: money(result.sgst + item.sgst),
      igst: money(result.igst + item.igst),
      gst: money(result.gst + item.gst),
      total: money(result.total + item.total),
    }),
    {
      subtotal: 0,
      discount: 0,
      taxable: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      gst: 0,
      total: 0,
    }
  );

  const paid =
    paymentMethod === "CREDIT"
      ? paidAmount
      : totals.total;

  const due = money(
    Math.max(0, totals.total - paid)
  );

  /* =========================================
     SUBMIT INVOICE
  ========================================= */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (saving || !user || !business) return;

    if (!cart.length) {
      toast.error("Add at least one product");
      return;
    }

    if (!placeOfSupply) {
      toast.error("Select place of supply");
      return;
    }

    for (const item of cart) {
      if (
        !Number.isFinite(item.quantity) ||
        item.quantity <= 0 ||
        item.quantity > item.product.stock ||
        Math.abs(
          item.quantity -
            Number(item.quantity.toFixed(3))
        ) > 0.0000001
      ) {
        toast.error(
          `Invalid quantity for ${item.product.name}`
        );
        return;
      }

      if (
        wholeUnit(item.product.unit) &&
        !Number.isInteger(item.quantity)
      ) {
        toast.error(
          `${item.product.name} requires whole-number quantity`
        );
        return;
      }

      if (
        !Number.isFinite(item.discount) ||
        item.discount < 0 ||
        money(item.discount) >
          money(
            item.quantity *
              item.product.sellingPrice
          )
      ) {
        toast.error("Invalid discount");
        return;
      }
    }

    if (
      !Number.isFinite(totals.total) ||
      totals.total <= 0
    ) {
      toast.error("Invalid invoice total");
      return;
    }

    if (paymentMethod === "CREDIT") {
      if (!isAdmin || !customerId) {
        toast.error(
          "Credit billing requires admin and a customer"
        );
        return;
      }

      if (
        !Number.isFinite(paidAmount) ||
        paidAmount < 0 ||
        paidAmount > totals.total
      ) {
        toast.error("Invalid paid amount");
        return;
      }
    }

    setSaving(true);

    try {
      const result = await createInvoice({
        customerId: customerId || undefined,

        items: cart.map((item) => ({
          productId: item.product._id,
          quantity: item.quantity,
          discount: isAdmin
            ? money(item.discount)
            : 0,
        })),

        paymentMethod,

        paidAmount:
          paymentMethod === "CREDIT"
            ? money(paidAmount)
            : undefined,

        paymentReference:
          paymentReference.trim(),

        placeOfSupply,

        notes: notes.trim(),
      });

      toast.success("Invoice created successfully");

      onSuccess(result.invoice);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Unable to confirm invoice. Check invoice history before retrying."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =========================================
     FORM UI
  ========================================= */

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">

      <div className="max-h-[94vh] w-full max-w-7xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

        <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5">

          <div className="flex items-center gap-3">
            <Receipt className="text-blue-600" size={30} />

            <div>
              <h2 className="text-2xl font-bold">
                Create Invoice
              </h2>

              <p className="text-sm text-slate-500">
                Billing and GST calculation
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={24} />
          </button>

        </header>

        {loading ? (
          <div className="flex justify-center p-16">
            <Loader2 className="animate-spin text-blue-600" />
          </div>
        ) : !business ? (
          <div className="p-8 text-red-600">
            Business configuration unavailable.
            Check backend settings.
          </div>
        ) : (

          <form onSubmit={handleSubmit}>

            <fieldset
              disabled={saving}
              className="space-y-6 p-5"
            >

              <div className="grid gap-4 md:grid-cols-2">

                <label>
                  <span className="mb-2 block font-medium">
                    Customer
                  </span>

                  <select
                    value={customerId}
                    onChange={(e) =>
                      setCustomerId(e.target.value)
                    }
                    className={inputStyle}
                  >
                    <option value="">
                      Walk-in Customer
                    </option>

                    {customers.map((customer) => (
                      <option
                        key={customer._id}
                        value={customer._id}
                      >
                        {customer.name} - {customer.phone}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span className="mb-2 block font-medium">
                    Place of Supply
                  </span>

                  <select
                    required
                    value={placeOfSupply}
                    onChange={(e) =>
                      setPlaceOfSupply(e.target.value)
                    }
                    className={inputStyle}
                  >
                    {Array.from(
                      new Set([business.state, ...states])
                    ).map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </label>

              </div>

              <div className="grid gap-6 xl:grid-cols-[1fr_2fr]">

                {/* PRODUCT SEARCH */}

                <section className="rounded-xl border p-4">

                  <h3 className="mb-4 text-lg font-bold">
                    Select Products
                  </h3>

                  <div className="relative mb-4">
                    <Search
                      size={18}
                      className="absolute left-3 top-3 text-slate-400"
                    />

                    <input
                      value={search}
                      onChange={(e) =>
                        setSearch(e.target.value)
                      }
                      placeholder="Search name or SKU..."
                      className={`${inputStyle} pl-10`}
                    />
                  </div>

                  <div className="max-h-96 space-y-2 overflow-y-auto">

                    {searching && (
                      <p className="p-4 text-center text-slate-500">
                        Loading products...
                      </p>
                    )}

                    {!searching && products.length === 0 && (
                      <p className="p-4 text-center text-slate-500">
                        No products found
                      </p>
                    )}

                    {!searching && products.map((product) => (
                      <div
                        key={product._id}
                        className="flex items-center justify-between gap-2 rounded-xl border p-3"
                      >

                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {product.name}
                          </p>

                          <p className="text-xs text-slate-500">
                            {product.sku}
                          </p>

                          <p className="text-sm text-green-700">
                            {currency(product.sellingPrice)}
                          </p>

                          <p className="text-xs text-slate-500">
                            Stock: {product.stock} {product.unit}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={
                            product.stock <= 0 ||
                            cart.some(
                              (item) =>
                                item.product._id === product._id
                            )
                          }
                          onClick={() => addProduct(product)}
                          className="rounded-lg bg-blue-600 p-2 text-white disabled:bg-slate-300"
                        >
                          <Plus size={18} />
                        </button>

                      </div>
                    ))}

                  </div>

                </section>

                {/* BILLING CART */}

                <section className="min-w-0 rounded-xl border p-4">

                  <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                    <ShoppingCart size={20} />
                    Billing Cart ({cart.length})
                  </h3>

                  {cart.length === 0 ? (
                    <div className="py-16 text-center text-slate-500">
                      Add products to start billing
                    </div>
                  ) : (

                    <div className="overflow-x-auto">

                      <table className="w-full min-w-[620px] text-sm">

                        <thead className="bg-slate-100">
                          <tr>
                            <th className="p-3 text-left">Product</th>
                            <th className="p-3">Price</th>
                            <th className="p-3">Qty</th>
                            {isAdmin && (
                              <th className="p-3">Discount</th>
                            )}
                            <th className="p-3">GST</th>
                            <th className="p-3">Total</th>
                            <th className="p-3"></th>
                          </tr>
                        </thead>

                        <tbody>

                          {cart.map((item, index) => (
                            <tr
                              key={item.product._id}
                              className="border-b"
                            >

                              <td className="p-3">
                                <p className="font-medium">
                                  {item.product.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {item.product.sku}
                                </p>
                              </td>

                              <td className="p-3 text-center">
                                {currency(item.product.sellingPrice)}
                              </td>

                              <td className="p-3">

                                <input
                                  type="number"
                                  required
                                  min={
                                    wholeUnit(item.product.unit)
                                      ? 1
                                      : 0.001
                                  }
                                  max={item.product.stock}
                                  step={
                                    wholeUnit(item.product.unit)
                                      ? 1
                                      : 0.001
                                  }
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateItem(
                                      item.product._id,
                                      "quantity",
                                      Number(e.target.value)
                                    )
                                  }
                                  className="w-20 rounded-lg border p-2"
                                />

                              </td>

                              {isAdmin && (
                                <td className="p-3">

                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    max={
                                      item.quantity *
                                      item.product.sellingPrice
                                    }
                                    value={item.discount}
                                    onChange={(e) =>
                                      updateItem(
                                        item.product._id,
                                        "discount",
                                        Number(e.target.value)
                                      )
                                    }
                                    className="w-24 rounded-lg border p-2"
                                  />

                                </td>
                              )}

                              <td className="p-3 text-center">
                                {item.product.gstRate}%
                              </td>

                              <td className="p-3 text-right font-semibold">
                                {currency(calculated[index].total)}
                              </td>

                              <td className="p-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeItem(item.product._id)
                                  }
                                  className="text-red-600"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </td>

                            </tr>
                          ))}

                        </tbody>

                      </table>

                    </div>

                  )}

                  {/* TOTALS */}

                  <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4">

                    {[
                      ["Subtotal", totals.subtotal],
                      ["Discount", totals.discount],
                      ["Taxable Amount", totals.taxable],
                      ["CGST", totals.cgst],
                      ["SGST", totals.sgst],
                      ["IGST", totals.igst],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex justify-between text-sm"
                      >
                        <span>{label}</span>
                        <span>{currency(Number(value))}</span>
                      </div>
                    ))}

                    <div className="flex justify-between border-t pt-3 text-xl font-bold text-blue-700">
                      <span>Grand Total</span>
                      <span>{currency(totals.total)}</span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Preview only. Final prices and tax
                      are calculated by the server.
                    </p>

                  </div>

                </section>

              </div>

              {/* PAYMENT INFORMATION */}

              <section className="rounded-xl border p-4">

                <h3 className="mb-4 text-lg font-bold">
                  Payment Information
                </h3>

                <div className="grid gap-4 md:grid-cols-3">

                  <label>
                    <span className="mb-2 block text-sm font-medium">
                      Payment Method
                    </span>

                    <select
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(
                          e.target.value as PaymentMethod
                        )
                      }
                      className={inputStyle}
                    >
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="CARD">Card</option>
                      <option value="BANK_TRANSFER">
                        Bank Transfer
                      </option>

                      {isAdmin && (
                        <option value="CREDIT">Credit</option>
                      )}
                    </select>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-medium">
                      Paid Amount
                    </span>

                    <input
                      type="number"
                      min={0}
                      max={totals.total}
                      step="0.01"
                      value={paid}
                      disabled={paymentMethod !== "CREDIT"}
                      onChange={(e) =>
                        setPaidAmount(Number(e.target.value))
                      }
                      className={inputStyle}
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-medium">
                      Payment Reference
                    </span>

                    <input
                      maxLength={100}
                      value={paymentReference}
                      onChange={(e) =>
                        setPaymentReference(e.target.value)
                      }
                      placeholder="Optional reference"
                      className={inputStyle}
                    />
                  </label>

                </div>

                <div className="mt-4 flex justify-between rounded-xl bg-orange-50 p-3 font-semibold text-orange-700">
                  <span>Due Amount</span>
                  <span>{currency(due)}</span>
                </div>

              </section>

              <label className="block">

                <span className="mb-2 block font-medium">
                  Notes
                </span>

                <textarea
                  rows={3}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={inputStyle}
                  placeholder="Optional invoice notes"
                />

              </label>

            </fieldset>

            <footer className="sticky bottom-0 flex justify-end gap-3 border-t bg-white p-5">

              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="rounded-xl border px-5 py-3"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  saving ||
                  !cart.length ||
                  !user
                }
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
              >
                {saving ? (
                  <Loader2
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <Receipt size={19} />
                )}

                {saving
                  ? "Creating..."
                  : "Generate Invoice"}

              </button>

            </footer>

          </form>

        )}

      </div>

    </div>
  );
}