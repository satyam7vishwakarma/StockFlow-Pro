import { useEffect, useState } from "react";

import {
  Package,
  PackageX,
  AlertTriangle,
  IndianRupee,
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import ProductForm from "../components/ProductForm";

import {
  getProducts,
  getProductStats,
  deleteProduct,
} from "../services/productService";

import type {
  Product,
  ProductStats,
} from "../types/product";

/* =========================================
   INITIAL STATISTICS
========================================= */

const initialStats: ProductStats = {
  totalProducts: 0,
  totalStock: 0,
  lowStock: 0,
  outOfStock: 0,
};

/* =========================================
   SAFE CURRENCY FORMATTER
========================================= */

const currency = (value?: number): string => {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value)
  ) {
    return "Unavailable";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
};

/* =========================================
   PRODUCTS PAGE
========================================= */

export default function Products() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [products, setProducts] =
    useState<Product[]>([]);

  const [stats, setStats] =
    useState<ProductStats>(initialStats);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [category, setCategory] = useState("");

  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);

  const [total, setTotal] = useState(0);

  const [refresh, setRefresh] = useState(0);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  /* Product Form States */

  const [showForm, setShowForm] =
    useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  /* =========================================
     SEARCH DEBOUNCE
  ========================================= */

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  /* =========================================
     FETCH PRODUCTS
  ========================================= */

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);
      setError(false);

      try {
        const response = await getProducts({
          search: debouncedSearch,
          category: category.trim() || undefined,
          status,
          page,
          limit: 10,
        });

        if (cancelled) return;

        setProducts(response.products);

        setTotal(response.pagination.total);

        const pages = Math.max(
          1,
          response.pagination.totalPages
        );

        setTotalPages(pages);

        if (page > pages) {
          setPage(pages);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setProducts([]);

          toast.error(
            "Failed to load products"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [
    debouncedSearch,
    category,
    status,
    page,
    refresh,
    isAdmin,
  ]);

  /* =========================================
     FETCH STATISTICS
  ========================================= */

  useEffect(() => {
    let cancelled = false;

    getProductStats()
      .then((response) => {
        if (!cancelled) {
          setStats(response.stats);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStats(initialStats);

          toast.error(
            "Failed to load statistics"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refresh, isAdmin]);

  /* =========================================
     ADD PRODUCT
  ========================================= */

  const handleAdd = () => {
    if (!isAdmin) {
      toast.error("Access denied");
      return;
    }

    setSelectedProduct(null);

    setShowForm(true);
  };

  /* =========================================
     EDIT PRODUCT
  ========================================= */

  const handleEdit = (product: Product) => {
    if (!isAdmin) {
      toast.error("Access denied");
      return;
    }

    if (
      typeof product.purchasePrice !== "number" ||
      !Number.isFinite(product.purchasePrice)
    ) {
      toast.error(
        "Purchase price is unavailable. Refresh the product list."
      );

      return;
    }

    setSelectedProduct(product);

    setShowForm(true);
  };

  /* =========================================
     CLOSE PRODUCT FORM
  ========================================= */

  const handleCloseForm = () => {
    setShowForm(false);

    setSelectedProduct(null);
  };

  /* =========================================
     REFRESH AFTER SAVE
  ========================================= */

  const handleFormSuccess = () => {
    if (!selectedProduct) {
      setPage(1);
      setSearch("");
      setDebouncedSearch("");
      setCategory("");
      setStatus("all");
    }

    setRefresh(
      (previous) => previous + 1
    );
  };

  /* =========================================
     DELETE PRODUCT
  ========================================= */

  const handleDelete = async (
    product: Product
  ) => {
    if (!isAdmin || deletingId) return;

    if (product.stock > 0) {
      toast.error(
        "Cannot delete a product with remaining stock"
      );

      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(product._id);

    try {
      await deleteProduct(product._id);

      toast.success(
        "Product deleted successfully"
      );

      setRefresh(
        (previous) => previous + 1
      );
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Failed to delete product"
      );
    } finally {
      setDeletingId(null);
    }
  };

  /* =========================================
     STATISTICS CARDS
  ========================================= */

  const statCards = [
    {
      title: "Total Products",
      value: stats.totalProducts,
      icon: Package,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Low Stock",
      value: stats.lowStock,
      icon: AlertTriangle,
      color: "bg-amber-100 text-amber-600",
    },
    {
      title: "Out of Stock",
      value: stats.outOfStock,
      icon: PackageX,
      color: "bg-red-100 text-red-600",
    },

    /* Admin Only Financial Statistics */

    ...(isAdmin
      ? [
          {
            title: "Inventory Value",
            value: currency(
              stats.inventoryValue
            ),
            icon: IndianRupee,
            color: "bg-green-100 text-green-600",
          },
        ]
      : []),
  ];

  /* =========================================
     STOCK STATUS COLORS
  ========================================= */

  const getStatusStyle = (
    stockStatus: string
  ) => {
    switch (stockStatus) {
      case "In Stock":
        return "bg-green-100 text-green-700";

      case "Low Stock":
        return "bg-amber-100 text-amber-700";

      default:
        return "bg-red-100 text-red-700";
    }
  };

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-900">
            Products
          </h1>

          <p className="mt-1 text-slate-500">
            {isAdmin
              ? "Manage your products and inventory"
              : "View products and stock availability"}
          </p>

        </div>

        {isAdmin && (
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
          >
            <Plus size={20} />

            Add Product
          </button>
        )}

      </div>

      {/* STATISTICS CARDS */}

      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
          isAdmin
            ? "xl:grid-cols-4"
            : "xl:grid-cols-3"
        }`}
      >

        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >

              <div
                className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}
              >
                <Icon size={24} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>

              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                {card.value}
              </h2>

            </div>
          );
        })}

      </div>

      {/* PRODUCT TABLE CONTAINER */}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* SEARCH AND FILTERS */}

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-5">

          {/* SEARCH */}

          <div className="relative min-w-52 flex-1">

            <Search
              size={19}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search name, SKU, barcode..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 outline-none focus:border-blue-500"
            />

          </div>

          {/* CATEGORY FILTER */}

          <input
            type="text"
            placeholder="Filter category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-4 py-2.5 outline-none focus:border-blue-500"
          />

          {/* STATUS FILTER */}

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 outline-none"
          >

            <option value="all">
              All Status
            </option>

            <option value="in-stock">
              In Stock
            </option>

            <option value="low-stock">
              Low Stock
            </option>

            <option value="out-of-stock">
              Out of Stock
            </option>

          </select>

          {/* REFRESH BUTTON */}

          <button
            title="Refresh products"
            aria-label="Refresh products"
            disabled={loading}
            onClick={() =>
              setRefresh(
                (previous) => previous + 1
              )
            }
            className="rounded-xl border border-slate-200 p-3 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >

            <RefreshCw
              size={19}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />

          </button>

        </div>

        {/* LOADING STATE */}

        {loading ? (

          <div className="flex flex-col items-center justify-center py-20">

            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

            <p className="mt-4 text-slate-500">
              Loading products...
            </p>

          </div>

        ) : error ? (

          /* ERROR STATE */

          <div className="py-20 text-center">

            <p className="font-medium text-red-600">
              Unable to load products
            </p>

            <button
              onClick={() =>
                setRefresh(
                  (previous) => previous + 1
                )
              }
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white"
            >
              Try Again
            </button>

          </div>

        ) : products.length === 0 ? (

          /* EMPTY STATE */

          <div className="flex flex-col items-center py-20">

            <Package
              size={60}
              className="text-slate-300"
            />

            <h3 className="mt-4 text-lg font-semibold text-slate-700">
              No products found
            </h3>

            <p className="mt-1 text-slate-500">
              {isAdmin
                ? "Add a product or change your filters"
                : "Try changing your search or filters"}
            </p>

            {isAdmin && (
              <button
                onClick={handleAdd}
                className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
              >

                <Plus size={18} />

                Add Product

              </button>
            )}

          </div>

        ) : (

          /* PRODUCTS TABLE */

          <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

              {/* TABLE HEADER */}

              <thead className="bg-slate-50 text-slate-500">

                <tr>

                  <th className="px-5 py-4">
                    Product
                  </th>

                  <th className="px-5 py-4">
                    Category
                  </th>

                  {/* ADMIN ONLY PURCHASE PRICE */}

                  {isAdmin && (
                    <th className="px-5 py-4">
                      Purchase Price
                    </th>
                  )}

                  <th className="px-5 py-4">
                    Selling Price
                  </th>

                  <th className="px-5 py-4">
                    Stock
                  </th>

                  <th className="px-5 py-4">
                    Status
                  </th>

                  {isAdmin && (
                    <th className="px-5 py-4">
                      Actions
                    </th>
                  )}

                </tr>

              </thead>

              {/* TABLE BODY */}

              <tbody className="divide-y divide-slate-100">

                {products.map((product) => (

                  <tr
                    key={product._id}
                    className="transition hover:bg-slate-50"
                  >

                    {/* PRODUCT NAME */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">

                          <Package size={23} />

                        </div>

                        <div>

                          <p className="font-semibold text-slate-900">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            SKU: {product.sku}
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* CATEGORY */}

                    <td className="px-5 py-4 text-slate-600">
                      {product.category}
                    </td>

                    {/* ADMIN ONLY PURCHASE PRICE */}

                    {isAdmin && (

                      <td className="px-5 py-4 text-slate-600">

                        {currency(
                          product.purchasePrice
                        )}

                      </td>

                    )}

                    {/* SELLING PRICE */}

                    <td className="px-5 py-4 font-semibold text-slate-900">

                      {currency(
                        product.sellingPrice
                      )}

                    </td>

                    {/* STOCK */}

                    <td className="px-5 py-4 text-slate-700">

                      {product.stock}{" "}
                      {product.unit}

                    </td>

                    {/* STOCK STATUS */}

                    <td className="px-5 py-4">

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-medium ${getStatusStyle(
                          product.stockStatus
                        )}`}
                      >
                        {product.stockStatus}
                      </span>

                    </td>

                    {/* ADMIN ACTIONS */}

                    {isAdmin && (

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-2">

                          {/* EDIT BUTTON */}

                          <button
                            title="Edit product"
                            aria-label="Edit product"
                            onClick={() =>
                              handleEdit(product)
                            }
                            disabled={
                              deletingId !== null
                            }
                            className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
                          >

                            <Pencil size={17} />

                          </button>

                          {/* DELETE BUTTON */}

                          <button
                            title={
                              product.stock > 0
                                ? "Remove remaining stock before deleting"
                                : "Delete product"
                            }
                            aria-label="Delete product"
                            disabled={
                              deletingId !== null ||
                              product.stock > 0
                            }
                            onClick={() =>
                              handleDelete(product)
                            }
                            className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >

                            <Trash2
                              size={17}
                              className={
                                deletingId === product._id
                                  ? "animate-pulse"
                                  : ""
                              }
                            />

                          </button>

                        </div>

                      </td>

                    )}

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* PAGINATION */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 p-5">

          <p className="text-sm text-slate-500">
            Total {total} products
          </p>

          <div className="flex items-center gap-3">

            {/* PREVIOUS PAGE */}

            <button
              aria-label="Previous page"
              disabled={
                page <= 1 || loading
              }
              onClick={() =>
                setPage(
                  (previous) => previous - 1
                )
              }
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 disabled:opacity-40"
            >

              <ChevronLeft size={20} />

            </button>

            {/* CURRENT PAGE */}

            <span className="text-sm font-medium text-slate-700">

              Page {page} of {totalPages}

            </span>

            {/* NEXT PAGE */}

            <button
              aria-label="Next page"
              disabled={
                page >= totalPages ||
                loading
              }
              onClick={() =>
                setPage(
                  (previous) => previous + 1
                )
              }
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 disabled:opacity-40"
            >

              <ChevronRight size={20} />

            </button>

          </div>

        </div>

      </div>

      {/* ADMIN ONLY PRODUCT FORM */}

      {isAdmin && showForm && (

        <ProductForm
          key={
            selectedProduct?._id || "new"
          }
          product={selectedProduct}
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
        />

      )}

    </div>
  );
}