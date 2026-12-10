import { useEffect, useState } from "react";

import {
  Package,
  AlertTriangle,
  PackageX,
  IndianRupee,
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  Search,
  Plus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  History,
  Boxes,
  Loader2,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

import StockMovementForm from "../components/StockMovementForm";

import {
  getInventoryProducts,
  getInventoryStats,
  getStockMovements,
  getLowStockProducts,
} from "../services/inventoryService";

import type { Product } from "../types/product";

import type {
  InventoryStats,
  InventoryStatus,
  StockMovement,
  MovementType,
} from "../types/inventory";

/* =========================================
   TYPES
========================================= */

type Tab = "products" | "movements" | "low-stock";

/* =========================================
   INITIAL STATISTICS
========================================= */

const initialStats: InventoryStats = {
  totalProducts: 0,
  totalStock: 0,
  inventoryValue: 0,
  potentialSalesValue: 0,
  potentialProfit: 0,
  lowStock: 0,
  outOfStock: 0,
  inStock: 0,
  stockIn: 0,
  stockOut: 0,
  adjustments: 0,
  totalMovements: 0,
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
   SAFE STOCK VALUE
========================================= */

const getStockValue = (
  product: Product
): string => {
  if (
    typeof product.purchasePrice !== "number" ||
    !Number.isFinite(product.purchasePrice) ||
    !Number.isFinite(product.stock)
  ) {
    return "Unavailable";
  }

  return currency(
    product.purchasePrice * product.stock
  );
};

/* =========================================
   MOVEMENT LABELS
========================================= */

const movementLabels: Record<MovementType, string> = {
  STOCK_IN: "Stock In",
  STOCK_OUT: "Stock Out",
  ADJUSTMENT: "Adjustment",
};

const inputClass =
  "rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500";

/* =========================================
   INVENTORY PAGE
========================================= */

export default function Inventory() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [tab, setTab] =
    useState<Tab>("products");

  const [products, setProducts] =
    useState<Product[]>([]);

  const [movements, setMovements] =
    useState<StockMovement[]>([]);

  const [stats, setStats] =
    useState<InventoryStats>(initialStats);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [statsError, setStatsError] =
    useState(false);

  const [statsLoading, setStatsLoading] =
    useState(true);

  const [search, setSearch] =
    useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] =
    useState<InventoryStatus>("all");

  const [movementType, setMovementType] =
    useState<MovementType | "all">("all");

  const [page, setPage] =
    useState(1);

  const [totalPages, setTotalPages] =
    useState(1);

  const [total, setTotal] =
    useState(0);

  const [refresh, setRefresh] =
    useState(0);

  const [showForm, setShowForm] =
    useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const activeTab: Tab =
    !isAdmin && tab === "movements"
      ? "products"
      : tab;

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
     LOAD INVENTORY DATA
  ========================================= */

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        /* Inventory Products */

        if (activeTab === "products") {
          const response =
            await getInventoryProducts({
              search:
                debouncedSearch.trim() ||
                undefined,
              status,
              page,
              limit: 10,
            });

          if (!cancelled) {
            setProducts(response.products);

            setTotal(
              response.pagination.total
            );

            const pages = Math.max(
              1,
              response.pagination.totalPages
            );

            setTotalPages(pages);

            if (page > pages) {
              setPage(pages);
            }
          }
        }

        /* Admin Only Movement History */

        if (
          activeTab === "movements" &&
          isAdmin
        ) {
          const response =
            await getStockMovements({
              search:
                debouncedSearch.trim() ||
                undefined,

              movementType:
                movementType === "all"
                  ? undefined
                  : movementType,

              page,
              limit: 10,
            });

          if (!cancelled) {
            setMovements(
              response.movements
            );

            setTotal(
              response.pagination.total
            );

            const pages = Math.max(
              1,
              response.pagination.totalPages
            );

            setTotalPages(pages);

            if (page > pages) {
              setPage(pages);
            }
          }
        }

        /* Low Stock Products */

        if (activeTab === "low-stock") {
          const response =
            await getLowStockProducts();

          const keyword =
            debouncedSearch
              .trim()
              .toLowerCase();

          const filtered =
            response.products.filter(
              (product) =>
                product.name
                  .toLowerCase()
                  .includes(keyword) ||
                product.sku
                  .toLowerCase()
                  .includes(keyword)
            );

          const pages = Math.max(
            1,
            Math.ceil(filtered.length / 10)
          );

          if (!cancelled) {
            setProducts(
              filtered.slice(
                (page - 1) * 10,
                page * 10
              )
            );

            setTotal(filtered.length);

            setTotalPages(pages);

            if (page > pages) {
              setPage(pages);
            }
          }
        }
      } catch {
        if (!cancelled) {
          setError(
            "Unable to load inventory data"
          );

          setProducts([]);
          setMovements([]);

          toast.error(
            "Unable to load inventory data"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    debouncedSearch,
    status,
    movementType,
    page,
    refresh,
    isAdmin,
  ]);

  /* =========================================
     ADMIN ONLY STATISTICS
  ========================================= */

  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;

    const loadStats = async () => {
      try {
        setStatsError(false);

        setStatsLoading(true);

        const response =
          await getInventoryStats();

        if (!cancelled) {
          setStats(response.stats);
        }
      } catch {
        if (!cancelled) {
          setStats(initialStats);

          setStatsError(true);
        }
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
        }
      }
    };

    void loadStats();

    return () => {
      cancelled = true;
    };
  }, [refresh, isAdmin]);

  /* =========================================
     TAB CHANGE
  ========================================= */

  const handleTabChange = (
    value: Tab
  ) => {
    if (
      value === "movements" &&
      !isAdmin
    ) {
      return;
    }

    setTab(value);
    setPage(1);
    setSearch("");
    setDebouncedSearch("");
    setStatus("all");
    setMovementType("all");
  };

  /* =========================================
     STOCK MOVEMENT FORM
  ========================================= */

  const handleOpenForm = (
    product?: Product
  ) => {
    if (!isAdmin) {
      toast.error("Access denied");
      return;
    }

    setSelectedProduct(
      product || null
    );

    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);

    setSelectedProduct(null);
  };

  const handleSuccess = () => {
    setRefresh(
      (previous) => previous + 1
    );
  };

  /* =========================================
     STATISTICS CARDS
  ========================================= */

  const statCards = isAdmin
    ? [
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
        {
          title: "Inventory Value",
          value: currency(
            stats.inventoryValue
          ),
          icon: IndianRupee,
          color: "bg-green-100 text-green-600",
        },
        {
          title: "Stock In Records",
          value: stats.stockIn,
          icon: ArrowDownLeft,
          color: "bg-emerald-100 text-emerald-600",
        },
        {
          title: "Stock Out Records",
          value: stats.stockOut,
          icon: ArrowUpRight,
          color: "bg-orange-100 text-orange-600",
        },
        {
          title: "Adjustments",
          value: stats.adjustments,
          icon: SlidersHorizontal,
          color: "bg-purple-100 text-purple-600",
        },
        {
          title: "Potential Profit",
          value: currency(
            stats.potentialProfit
          ),
          icon: IndianRupee,
          color: "bg-cyan-100 text-cyan-600",
        },
      ]
    : [];

  /* =========================================
     INVENTORY TABS
  ========================================= */

  const tabs = [
    {
      value: "products" as const,
      label: "Inventory Products",
      icon: Boxes,
    },

    ...(isAdmin
      ? [
          {
            value: "movements" as const,
            label: "Movement History",
            icon: History,
          },
        ]
      : []),

    {
      value: "low-stock" as const,
      label: "Low Stock Alerts",
      icon: AlertTriangle,
    },
  ];

  /* =========================================
     STOCK STATUS BADGE
  ========================================= */

  const stockBadge = (
    product: Product
  ) => {
    if (product.stock === 0) {
      return "bg-red-100 text-red-700";
    }

    if (
      product.stock <= product.minStock
    ) {
      return "bg-amber-100 text-amber-700";
    }

    return "bg-green-100 text-green-700";
  };

  /* =========================================
     MOVEMENT STATUS BADGE
  ========================================= */

  const movementBadge = (
    type: MovementType
  ) => {
    if (type === "STOCK_IN") {
      return "bg-green-100 text-green-700";
    }

    if (type === "STOCK_OUT") {
      return "bg-red-100 text-red-700";
    }

    return "bg-blue-100 text-blue-700";
  };

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>

          <h1 className="text-2xl font-bold text-slate-900">
            Inventory Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Monitor stock levels and inventory movements"
              : "View stock levels and low stock alerts"}
          </p>

        </div>

        {isAdmin && (

          <button
            onClick={() =>
              handleOpenForm()
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >

            <Plus size={20} />

            Stock Movement

          </button>

        )}

      </div>

      {/* ADMIN ONLY STATISTICS */}

      {isAdmin && (

        <>

          {statsError ? (

            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

              Inventory statistics are unavailable.

              <button
                onClick={() =>
                  setRefresh(
                    (previous) => previous + 1
                  )
                }
                className="ml-3 font-semibold underline"
              >
                Retry
              </button>

            </div>

          ) : (

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              {statCards.map((card) => {
                const Icon = card.icon;

                return (

                  <div
                    key={card.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >

                    <div className="flex items-center justify-between">

                      <div>

                        <p className="text-sm font-medium text-slate-500">
                          {card.title}
                        </p>

                        <h2 className="mt-2 text-2xl font-bold text-slate-900">
                          {statsLoading
                            ? "..."
                            : card.value}
                        </h2>

                      </div>

                      <div
                        className={`rounded-xl p-3 ${card.color}`}
                      >

                        <Icon size={24} />

                      </div>

                    </div>

                  </div>

                );
              })}

            </div>

          )}

        </>

      )}

      {/* INVENTORY TABS */}

      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">

        {tabs.map((item) => {
          const Icon = item.icon;

          return (

            <button
              key={item.value}
              onClick={() =>
                handleTabChange(item.value)
              }
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === item.value
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >

              <Icon size={18} />

              {item.label}

            </button>

          );
        })}

      </div>

      {/* SEARCH AND FILTERS */}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:flex-row">

        {/* SEARCH */}

        <div className="relative flex-1">

          <Search
            size={18}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            type="text"
            placeholder={
              activeTab === "movements"
                ? "Search product, SKU or reference..."
                : "Search product or SKU..."
            }
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className={`${inputClass} w-full pl-10`}
          />

        </div>

        {/* STOCK STATUS FILTER */}

        {activeTab === "products" && (

          <select
            value={status}
            onChange={(e) => {
              setStatus(
                e.target.value as InventoryStatus
              );

              setPage(1);
            }}
            className={inputClass}
          >

            <option value="all">
              All Stock Status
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

        )}

        {/* ADMIN MOVEMENT FILTER */}

        {isAdmin &&
          activeTab === "movements" && (

          <select
            value={movementType}
            onChange={(e) => {
              setMovementType(
                e.target.value as
                  MovementType | "all"
              );

              setPage(1);
            }}
            className={inputClass}
          >

            <option value="all">
              All Movements
            </option>

            <option value="STOCK_IN">
              Stock In
            </option>

            <option value="STOCK_OUT">
              Stock Out
            </option>

            <option value="ADJUSTMENT">
              Adjustment
            </option>

          </select>

        )}

        {/* REFRESH */}

        <button
          disabled={loading}
          onClick={() =>
            setRefresh(
              (previous) => previous + 1
            )
          }
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >

          <RefreshCw
            size={18}
            className={
              loading
                ? "animate-spin"
                : ""
            }
          />

          Refresh

        </button>

      </div>

      {/* MAIN CONTENT */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* LOADING */}

        {loading ? (

          <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">

            <Loader2
              size={26}
              className="animate-spin text-blue-600"
            />

            Loading inventory...

          </div>

        ) : error ? (

          /* ERROR STATE */

          <div className="p-12 text-center">

            <AlertTriangle
              size={40}
              className="mx-auto text-red-500"
            />

            <p className="mt-3 text-red-600">
              {error}
            </p>

            <button
              onClick={() =>
                setRefresh(
                  (previous) => previous + 1
                )
              }
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2 text-white"
            >
              Try Again
            </button>

          </div>

        ) : (

          <>

            {/* INVENTORY PRODUCTS */}

            {activeTab !== "movements" ? (

              products.length === 0 ? (

                <div className="p-12 text-center">

                  <Package
                    size={44}
                    className="mx-auto text-slate-300"
                  />

                  <h3 className="mt-4 font-semibold text-slate-700">
                    No products found
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {activeTab === "low-stock"
                      ? "No matching low-stock products."
                      : "Try changing your search or filters."}
                  </p>

                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full whitespace-nowrap text-left text-sm">

                    {/* TABLE HEADER */}

                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">

                      <tr>

                        <th className="px-5 py-4">
                          Product
                        </th>

                        <th className="px-5 py-4">
                          SKU
                        </th>

                        <th className="px-5 py-4">
                          Category
                        </th>

                        <th className="px-5 py-4">
                          Current Stock
                        </th>

                        <th className="px-5 py-4">
                          Min. Stock
                        </th>

                        {/* ADMIN ONLY STOCK VALUE */}

                        {isAdmin && (

                          <th className="px-5 py-4">
                            Stock Value
                          </th>

                        )}

                        <th className="px-5 py-4">
                          Status
                        </th>

                        {isAdmin && (

                          <th className="px-5 py-4">
                            Action
                          </th>

                        )}

                      </tr>

                    </thead>

                    {/* TABLE BODY */}

                    <tbody className="divide-y divide-slate-100">

                      {products.map((product) => (

                        <tr
                          key={product._id}
                          className="hover:bg-slate-50"
                        >

                          {/* PRODUCT NAME */}

                          <td className="px-5 py-4">

                            <div className="flex items-center gap-3">

                              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">

                                <Package size={20} />

                              </div>

                              <span className="font-semibold text-slate-800">
                                {product.name}
                              </span>

                            </div>

                          </td>

                          {/* SKU */}

                          <td className="px-5 py-4 text-slate-600">
                            {product.sku}
                          </td>

                          {/* CATEGORY */}

                          <td className="px-5 py-4 text-slate-600">
                            {product.category}
                          </td>

                          {/* CURRENT STOCK */}

                          <td className="px-5 py-4 font-bold text-slate-800">

                            {product.stock}{" "}
                            {product.unit}

                          </td>

                          {/* MINIMUM STOCK */}

                          <td className="px-5 py-4 text-slate-600">

                            {product.minStock}{" "}
                            {product.unit}

                          </td>

                          {/* ADMIN ONLY STOCK VALUE */}

                          {isAdmin && (

                            <td className="px-5 py-4 font-semibold text-slate-700">

                              {getStockValue(
                                product
                              )}

                            </td>

                          )}

                          {/* STOCK STATUS */}

                          <td className="px-5 py-4">

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${stockBadge(
                                product
                              )}`}
                            >

                              {product.stockStatus}

                            </span>

                          </td>

                          {/* ADMIN ONLY ACTION */}

                          {isAdmin && (

                            <td className="px-5 py-4">

                              <button
                                onClick={() =>
                                  handleOpenForm(
                                    product
                                  )
                                }
                                className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 font-medium text-blue-600 hover:bg-blue-100"
                              >

                                <SlidersHorizontal
                                  size={16}
                                />

                                Manage

                              </button>

                            </td>

                          )}

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )

            ) : isAdmin ? (

              /* ADMIN ONLY MOVEMENT HISTORY */

              movements.length === 0 ? (

                <div className="p-12 text-center">

                  <History
                    size={44}
                    className="mx-auto text-slate-300"
                  />

                  <h3 className="mt-4 font-semibold text-slate-700">
                    No stock movements found
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Stock movement records will appear here.
                  </p>

                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full whitespace-nowrap text-left text-sm">

                    {/* MOVEMENT TABLE HEADER */}

                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">

                      <tr>

                        <th className="px-5 py-4">
                          Product
                        </th>

                        <th className="px-5 py-4">
                          Movement
                        </th>

                        <th className="px-5 py-4">
                          Reason
                        </th>

                        <th className="px-5 py-4">
                          Quantity
                        </th>

                        <th className="px-5 py-4">
                          Previous Stock
                        </th>

                        <th className="px-5 py-4">
                          New Stock
                        </th>

                        <th className="px-5 py-4">
                          Reference
                        </th>

                        <th className="px-5 py-4">
                          Performed By
                        </th>

                        <th className="px-5 py-4">
                          Date
                        </th>

                      </tr>

                    </thead>

                    {/* MOVEMENT TABLE BODY */}

                    <tbody className="divide-y divide-slate-100">

                      {movements.map((movement) => (

                        <tr
                          key={movement._id}
                          className="hover:bg-slate-50"
                        >

                          {/* PRODUCT */}

                          <td className="px-5 py-4">

                            <p className="font-semibold text-slate-800">

                              {movement.productName}

                            </p>

                            <p className="mt-1 text-xs text-slate-500">

                              {movement.sku}

                            </p>

                          </td>

                          {/* MOVEMENT TYPE */}

                          <td className="px-5 py-4">

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${movementBadge(
                                movement.movementType
                              )}`}
                            >

                              {
                                movementLabels[
                                  movement.movementType
                                ]
                              }

                            </span>

                          </td>

                          {/* REASON */}

                          <td className="px-5 py-4 text-slate-600">

                            {movement.reason.replace(
                              /_/g,
                              " "
                            )}

                          </td>

                          {/* STOCK CHANGE */}

                          <td
                            className={`px-5 py-4 font-bold ${
                              movement.stockChange < 0
                                ? "text-red-600"
                                : "text-green-600"
                            }`}
                          >

                            {movement.stockChange > 0
                              ? "+"
                              : ""}

                            {movement.stockChange}{" "}
                            {movement.unit}

                          </td>

                          {/* PREVIOUS STOCK */}

                          <td className="px-5 py-4 text-slate-600">

                            {movement.previousStock}

                          </td>

                          {/* NEW STOCK */}

                          <td className="px-5 py-4 font-bold text-slate-800">

                            {movement.newStock}

                          </td>

                          {/* REFERENCE NUMBER */}

                          <td className="px-5 py-4 text-slate-600">

                            {movement.referenceNumber ||
                              "—"}

                          </td>

                          {/* PERFORMED BY */}

                          <td className="px-5 py-4 text-slate-600">

                            {movement.performedBy &&
                            typeof movement.performedBy ===
                              "object"
                              ? movement.performedBy.name
                              : "Unknown"}

                          </td>

                          {/* DATE */}

                          <td className="px-5 py-4 text-slate-600">

                            {new Date(
                              movement.createdAt
                            ).toLocaleString("en-IN")}

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )

            ) : null}

            {/* PAGINATION */}

            {total > 0 && (

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-4">

                <p className="text-sm text-slate-500">

                  Showing {(page - 1) * 10 + 1}–
                  {Math.min(page * 10, total)} of{" "}
                  {total} records

                </p>

                <div className="flex items-center gap-3">

                  {/* PREVIOUS PAGE */}

                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={
                      page <= 1 || loading
                    }
                    onClick={() =>
                      setPage(
                        (previous) => previous - 1
                      )
                    }
                    className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >

                    <ChevronLeft size={20} />

                  </button>

                  {/* CURRENT PAGE */}

                  <span className="text-sm font-medium text-slate-700">

                    Page {page} of {totalPages}

                  </span>

                  {/* NEXT PAGE */}

                  <button
                    type="button"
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
                    className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >

                    <ChevronRight size={20} />

                  </button>

                </div>

              </div>

            )}

          </>

        )}

      </div>

      {/* ADMIN ONLY STOCK MOVEMENT FORM */}

      {isAdmin && showForm && (

        <StockMovementForm
          key={
            selectedProduct?._id ||
            "new-movement"
          }
          product={selectedProduct}
          onClose={handleCloseForm}
          onSuccess={handleSuccess}
        />

      )}

    </div>
  );
}