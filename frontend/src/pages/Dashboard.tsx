import { useEffect, useState } from "react";

import {
  Package,
  IndianRupee,
  Users,
  AlertTriangle,
  Receipt,
  TrendingUp,
  RefreshCw,
  Loader2,
  ShoppingCart,
  Boxes,
  ArrowRight,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

import {
  getProductStats,
  getProducts,
} from "../services/productService";

import {
  getInvoiceStats,
  getInvoices,
} from "../services/invoiceService";

import {
  getCustomerStats,
} from "../services/customerService";

import {
  getSalesReport,
} from "../services/reportService";

import type {
  Product,
  ProductStats,
} from "../types/product";

import type {
  Invoice,
  InvoiceStats,
} from "../types/invoice";

import type {
  CustomerStats,
} from "../types/customer";

import type {
  SalesTrend,
} from "../types/report";

/* =========================================
   HELPERS
========================================= */

const currency = (value?: number) => {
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

const formatNumber = (value?: number) =>
  typeof value === "number" &&
  Number.isFinite(value)
    ? value.toLocaleString("en-IN")
    : "Unavailable";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
  });

const chartColors = [
  "#22c55e",
  "#f59e0b",
  "#ef4444",
];

/* =========================================
   DASHBOARD COMPONENT
========================================= */

export default function Dashboard() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [productStats, setProductStats] =
    useState<ProductStats | null>(null);

  const [invoiceStats, setInvoiceStats] =
    useState<InvoiceStats | null>(null);

  const [customerStats, setCustomerStats] =
    useState<CustomerStats | null>(null);

  const [recentInvoices, setRecentInvoices] =
    useState<Invoice[]>([]);

  const [lowStockProducts, setLowStockProducts] =
    useState<Product[]>([]);

  const [salesTrend, setSalesTrend] =
    useState<SalesTrend[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [lastUpdated, setLastUpdated] =
    useState<Date | null>(null);

  /* =========================================
     FETCH LIVE DATA
  ========================================= */

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      setProductStats(null);
      setInvoiceStats(null);
      setCustomerStats(null);
      setRecentInvoices([]);
      setLowStockProducts([]);
      setSalesTrend([]);
      setLastUpdated(null);

      try {
        const [
          productResult,
          invoiceResult,
          lowStockResult,
          outOfStockResult,
        ] = await Promise.all([
          getProductStats(),

          getInvoices({
            page: 1,
            limit: 5,
          }),

          getProducts({
            status: "low-stock",
            page: 1,
            limit: 5,
          }),

          getProducts({
            status: "out-of-stock",
            page: 1,
            limit: 5,
          }),
        ]);

        if (!active) return;

        setProductStats(productResult.stats);

        setRecentInvoices(
          invoiceResult.invoices
        );

        setLowStockProducts([
          ...outOfStockResult.products,
          ...lowStockResult.products,
        ].slice(0, 5));

        if (isAdmin) {
          const [
            billingResult,
            customerResult,
            reportResult,
          ] = await Promise.all([
            getInvoiceStats(),

            getCustomerStats(),

            getSalesReport({
              period: "monthly",
            }),
          ]);

          if (!active) return;

          setInvoiceStats(
            billingResult.stats
          );

          setCustomerStats(
            customerResult.stats
          );

          setSalesTrend(
            reportResult.salesTrend
          );
        }

        if (active) {
          setLastUpdated(new Date());
        }

      } catch {
        if (!active) return;

        setError(
          "Unable to load dashboard data. Please refresh."
        );

        toast.error(
          "Failed to load dashboard"
        );

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (user) {
      void loadDashboard();
    }

    return () => {
      active = false;
    };

  }, [user, isAdmin, refreshKey]);

  /* =========================================
     AUTOMATIC REFRESH
  ========================================= */

  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshKey(
        (previous) => previous + 1
      );
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  /* =========================================
     STATISTICS CARDS
  ========================================= */

  const statCards = [
    {
      title: "Total Products",
      value: formatNumber(
        productStats?.totalProducts
      ),
      icon: Package,
      color: "bg-blue-100 text-blue-600",
      path: "/products",
    },

    {
      title: "Low Stock Products",
      value: formatNumber(
        productStats?.lowStock
      ),
      icon: AlertTriangle,
      color: "bg-orange-100 text-orange-600",
      path: "/inventory",
    },

    {
      title: "Out of Stock",
      value: formatNumber(
        productStats?.outOfStock
      ),
      icon: Boxes,
      color: "bg-red-100 text-red-600",
      path: "/inventory",
    },

    ...(isAdmin
      ? [
          {
            title: "Total Billed Sales",
            value: currency(
              invoiceStats?.totalSales
            ),
            icon: IndianRupee,
            color: "bg-green-100 text-green-600",
            path: "/billing",
          },

          {
            title: "Gross Profit",
            value: currency(
              invoiceStats?.totalProfit
            ),
            icon: TrendingUp,
            color: "bg-purple-100 text-purple-600",
            path: "/reports",
          },

          {
            title: "Total Customers",
            value: formatNumber(
              customerStats?.totalCustomers
            ),
            icon: Users,
            color: "bg-cyan-100 text-cyan-600",
            path: "/customers",
          },

          {
            title: "Total Invoices",
            value: formatNumber(
              invoiceStats?.totalInvoices
            ),
            icon: Receipt,
            color: "bg-indigo-100 text-indigo-600",
            path: "/billing",
          },

          {
            title: "Inventory Value",
            value: currency(
              productStats?.inventoryValue
            ),
            icon: ShoppingCart,
            color: "bg-emerald-100 text-emerald-600",
            path: "/inventory",
          },
        ]
      : []),
  ];

  /* =========================================
     INVENTORY CHART
  ========================================= */

  const inventoryChart = productStats
    ? [
        {
          name: "In Stock",
          value: Math.max(
            0,
            productStats.totalProducts -
              productStats.lowStock -
              productStats.outOfStock
          ),
        },

        {
          name: "Low Stock",
          value: productStats.lowStock,
        },

        {
          name: "Out of Stock",
          value: productStats.outOfStock,
        },
      ]
    : [];

  /* =========================================
     DASHBOARD UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-900">
            Dashboard
          </h1>

          <p className="mt-1 text-slate-500">
            Welcome back, {user?.name || "User"}!
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Monitor your business performance
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-3">

          {lastUpdated && (
            <span className="text-xs text-slate-500">
              Updated:{" "}
              {lastUpdated.toLocaleTimeString("en-IN")}
            </span>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              setRefreshKey(
                (previous) => previous + 1
              )
            }
            className="flex items-center gap-2 rounded-xl border bg-white px-4 py-3 disabled:opacity-50"
          >

            <RefreshCw
              size={18}
              className={
                loading ? "animate-spin" : ""
              }
            />

            Refresh

          </button>

          <Link
            to="/billing"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
          >

            <Receipt size={18} />

            New Sale

          </Link>

        </div>

      </div>

      {/* LOADING */}

      {loading ? (

        <div className="flex flex-col items-center justify-center rounded-2xl border bg-white py-24">

          <Loader2
            size={36}
            className="animate-spin text-blue-600"
          />

          <p className="mt-4 text-slate-500">
            Loading business data...
          </p>

        </div>

      ) : error ? (

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {error}
        </div>

      ) : (

        <>

          {/* STATISTICS */}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {statCards.map((card) => {

              const Icon = card.icon;

              return (

                <Link
                  key={card.title}
                  to={card.path}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >

                  <div className="flex items-center justify-between gap-3">

                    <div className="min-w-0">

                      <p className="text-sm text-slate-500">
                        {card.title}
                      </p>

                      <h2 className="mt-2 break-words text-2xl font-bold text-slate-900">
                        {card.value}
                      </h2>

                    </div>

                    <div className={`rounded-xl p-3 ${card.color}`}>

                      <Icon size={24} />

                    </div>

                  </div>

                </Link>

              );

            })}

          </div>

          {/* CHARTS */}

          <div className={`grid gap-6 ${
            isAdmin
              ? "xl:grid-cols-3"
              : "grid-cols-1"
          }`}>

            {isAdmin && (

              <section className="min-w-0 rounded-2xl border bg-white p-5 shadow-sm xl:col-span-2">

                <div className="mb-5 flex items-center justify-between">

                  <div>

                    <h2 className="text-lg font-bold">
                      Sales Overview
                    </h2>

                    <p className="text-sm text-slate-500">
                      Current month
                    </p>

                  </div>

                  <Link
                    to="/reports"
                    className="text-sm font-medium text-blue-600"
                  >
                    View Reports
                  </Link>

                </div>

                {salesTrend.length === 0 ? (

                  <div className="py-24 text-center text-slate-500">
                    No sales recorded this month
                  </div>

                ) : (

                  <ResponsiveContainer
                    width="100%"
                    height={320}
                  >

                    <AreaChart data={salesTrend}>

                      <defs>

                        <linearGradient
                          id="salesGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >

                          <stop
                            offset="5%"
                            stopColor="#2563eb"
                            stopOpacity={0.35}
                          />

                          <stop
                            offset="95%"
                            stopColor="#2563eb"
                            stopOpacity={0.02}
                          />

                        </linearGradient>

                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        dataKey="date"
                        fontSize={11}
                      />

                      <YAxis fontSize={11} />

                      <Tooltip />

                      <Legend />

                      <Area
                        type="monotone"
                        dataKey="sales"
                        name="Billed Sales"
                        stroke="#2563eb"
                        strokeWidth={3}
                        fill="url(#salesGradient)"
                      />

                      <Area
                        type="monotone"
                        dataKey="profit"
                        name="Gross Profit"
                        stroke="#16a34a"
                        strokeWidth={2}
                        fill="#dcfce7"
                        fillOpacity={0.4}
                      />

                    </AreaChart>

                  </ResponsiveContainer>

                )}

              </section>

            )}

            {/* INVENTORY PIE CHART */}

            <section className="min-w-0 rounded-2xl border bg-white p-5 shadow-sm">

              <h2 className="text-lg font-bold">
                Inventory Status
              </h2>

              <p className="text-sm text-slate-500">
                Product stock distribution
              </p>

              {!productStats?.totalProducts ? (

                <div className="py-24 text-center text-slate-500">
                  No products available
                </div>

              ) : (

                <ResponsiveContainer
                  width="100%"
                  height={320}
                >

                  <PieChart>

                    <Pie
                      data={inventoryChart}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                    >

                      {inventoryChart.map(
                        (item, index) => (

                          <Cell
                            key={item.name}
                            fill={
                              chartColors[
                                index % chartColors.length
                              ]
                            }
                          />

                        )
                      )}

                    </Pie>

                    <Tooltip />

                    <Legend />

                  </PieChart>

                </ResponsiveContainer>

              )}

            </section>

          </div>

          {/* RECENT INVOICES */}

          <section className="rounded-2xl border bg-white shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">

              <div>

                <h2 className="text-lg font-bold">
                  Recent Invoices
                </h2>

                <p className="text-sm text-slate-500">
                  Latest billing transactions
                </p>

              </div>

              <Link
                to="/billing"
                className="flex items-center gap-2 text-sm font-medium text-blue-600"
              >

                View All

                <ArrowRight size={16} />

              </Link>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-sm">

                <thead className="bg-slate-50">

                  <tr>

                    <th className="p-4 text-left">
                      Invoice
                    </th>

                    <th className="p-4 text-left">
                      Customer
                    </th>

                    <th className="p-4 text-left">
                      Date
                    </th>

                    <th className="p-4 text-right">
                      Amount
                    </th>

                    <th className="p-4 text-center">
                      Payment
                    </th>

                    <th className="p-4 text-center">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {recentInvoices.map((invoice) => (

                    <tr
                      key={invoice._id}
                      className="border-t hover:bg-slate-50"
                    >

                      <td className="p-4 font-semibold text-blue-600">
                        {invoice.invoiceNumber}
                      </td>

                      <td className="p-4">
                        {invoice.customerName}
                      </td>

                      <td className="p-4 text-slate-500">
                        {formatDate(invoice.invoiceDate)}
                      </td>

                      <td className="p-4 text-right font-semibold">
                        {currency(invoice.grandTotal)}
                      </td>

                      <td className="p-4 text-center">

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          invoice.paymentStatus === "PAID"
                            ? "bg-green-100 text-green-700"
                            : invoice.paymentStatus === "PARTIAL"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-red-100 text-red-700"
                        }`}>

                          {invoice.paymentStatus}

                        </span>

                      </td>

                      <td className="p-4 text-center">
                        {invoice.status}
                      </td>

                    </tr>

                  ))}

                  {recentInvoices.length === 0 && (

                    <tr>

                      <td
                        colSpan={6}
                        className="p-12 text-center text-slate-500"
                      >
                        No invoices found
                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </section>

          {/* LOW STOCK ALERTS */}

          <section className="rounded-2xl border bg-white shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">

              <div className="flex items-center gap-3">

                <AlertTriangle
                  size={25}
                  className="text-orange-500"
                />

                <div>

                  <h2 className="text-lg font-bold">
                    Stock Alerts
                  </h2>

                  <p className="text-sm text-slate-500">
                    Products requiring attention
                  </p>

                </div>

              </div>

              <Link
                to="/inventory"
                className="flex items-center gap-2 text-sm font-medium text-blue-600"
              >

                View Inventory

                <ArrowRight size={16} />

              </Link>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[600px] text-sm">

                <thead className="bg-slate-50">

                  <tr>

                    <th className="p-4 text-left">
                      Product
                    </th>

                    <th className="p-4 text-left">
                      SKU
                    </th>

                    <th className="p-4 text-right">
                      Current Stock
                    </th>

                    <th className="p-4 text-right">
                      Minimum Stock
                    </th>

                    <th className="p-4 text-center">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {lowStockProducts.map((product) => (

                    <tr
                      key={product._id}
                      className="border-t"
                    >

                      <td className="p-4 font-medium">
                        {product.name}
                      </td>

                      <td className="p-4 text-slate-500">
                        {product.sku}
                      </td>

                      <td className="p-4 text-right font-bold text-red-600">
                        {product.stock} {product.unit}
                      </td>

                      <td className="p-4 text-right">
                        {product.minStock} {product.unit}
                      </td>

                      <td className="p-4 text-center">

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          product.stock === 0
                            ? "bg-red-100 text-red-700"
                            : "bg-orange-100 text-orange-700"
                        }`}>

                          {product.stock === 0
                            ? "Out of Stock"
                            : "Low Stock"}

                        </span>

                      </td>

                    </tr>

                  ))}

                  {lowStockProducts.length === 0 && (

                    <tr>

                      <td
                        colSpan={5}
                        className="p-12 text-center text-green-600"
                      >
                        All products have sufficient stock
                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </section>

          <p className="text-xs text-slate-500">
            Dashboard data is fetched from the database
            and refreshed every 60 seconds.
            Financial statistics are available only
            to administrators.
          </p>

        </>

      )}

    </div>
  );
}