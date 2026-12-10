import { useEffect, useState } from "react";

import {
  BarChart3,
  IndianRupee,
  TrendingUp,
  Receipt,
  Wallet,
  Download,
  RefreshCw,
  CalendarDays,
  ShieldAlert,
  Loader2,
  Percent,
  Package,
} from "lucide-react";

import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  LineChart,
  Line,
} from "recharts";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

import {
  getSalesReport,
} from "../services/reportService";

import type {
  ReportPeriod,
  ReportFilters,
  SalesReportResponse,
} from "../types/report";

/* =========================================
   HELPERS
========================================= */

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

const number = (value: number) =>
  value.toLocaleString("en-IN", {
    maximumFractionDigits: 3,
  });

const getToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  return `${get("year")}-${get("month")}-${get("day")}`;
};

const inputStyle =
  "rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-blue-500";

const csvCell = (value: unknown) => {
  let text = String(value ?? "");

  if (
    typeof value === "string" &&
    /^[\s]*[=+\-@\t\r\n]/.test(text)
  ) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

/* =========================================
   REPORTS PAGE
========================================= */

export default function Reports() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [period, setPeriod] =
    useState<ReportPeriod>("monthly");

  const [startDate, setStartDate] =
    useState(getToday().slice(0, 7) + "-01");

  const [endDate, setEndDate] =
    useState(getToday());

  const [filters, setFilters] =
    useState<ReportFilters>({
      period: "monthly",
    });

  const [report, setReport] =
    useState<SalesReportResponse | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [errorMessage, setErrorMessage] =
    useState("");

  /* =========================================
     FETCH REPORT
  ========================================= */

  useEffect(() => {
    let active = true;

    if (!isAdmin) {
      setReport(null);
      setLoading(false);
      return;
    }

    async function loadReport() {
      setLoading(true);
      setErrorMessage("");
      setReport(null);

      try {
        const result =
          await getSalesReport(filters);

        if (active) {
          setReport(result);
        }
      } catch (error) {
        if (!active) return;

        const message = axios.isAxiosError(error)
          ? error.response?.data?.message
          : undefined;

        const text =
          typeof message === "string"
            ? message
            : "Failed to load sales report";

        setErrorMessage(text);
        toast.error(text);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadReport();

    return () => {
      active = false;
    };
  }, [isAdmin, filters, refreshKey]);

  /* =========================================
     APPLY FILTERS
  ========================================= */

  const applyFilters = () => {
    if (period === "custom") {
      if (
        !startDate ||
        !endDate ||
        startDate > endDate
      ) {
        toast.error("Select a valid date range");
        return;
      }

      const days =
        (Date.parse(endDate) -
          Date.parse(startDate)) /
          86400000 + 1;

      if (days > 366) {
        toast.error("Maximum range is 366 days");
        return;
      }

      setFilters({
        period,
        startDate,
        endDate,
      });

      return;
    }

    setFilters({ period });
  };

  /* =========================================
     CSV EXPORT
  ========================================= */

  const exportCSV = () => {
    if (!report || !isAdmin || loading) return;

    const summary = report.summary;

    const rows: unknown[][] = [
      ["StockFlow Pro - Sales Report"],
      ["Start Date", report.startDate],
      ["End Date", report.endDate],
      [],
      ["SUMMARY", "VALUE"],
      ["Total Invoices", summary.totalInvoices],
      ["Total Billed Sales", summary.totalSales],
      ["Net Sales", summary.netSales],
      ["Total Cost", summary.totalCost],
      ["Gross Profit", summary.totalProfit],
      ["Total Discount", summary.totalDiscount],
      ["Total GST", summary.totalGST],
      ["CGST", summary.totalCGST],
      ["SGST", summary.totalSGST],
      ["IGST", summary.totalIGST],
      ["Total Paid", summary.totalPaid],
      ["Total Due", summary.totalDue],
      ["Average Invoice Value", summary.averageInvoiceValue],
      ["Profit Margin (%)", summary.profitMargin],
      [],
      ["SALES TREND"],
      ["Date", "Sales", "Profit", "Invoices"],

      ...report.salesTrend.map((item) => [
        item.date,
        item.sales,
        item.profit,
        item.invoices,
      ]),

      [],
      ["TOP PRODUCTS"],
      ["Product", "SKU", "Quantity", "Unit", "Net Revenue", "GST"],

      ...report.topProducts.map((item) => [
        item.productName,
        item.sku,
        item.quantity,
        item.unit,
        item.revenue,
        item.gst,
      ]),

      [],
      ["PAYMENT BREAKDOWN"],
      ["Method", "Invoices", "Paid", "Due"],

      ...report.paymentBreakdown.map((item) => [
        item.method,
        item.invoices,
        item.amount,
        item.dueAmount,
      ]),

      [],
      ["GST BREAKDOWN"],
      ["GST Rate", "Taxable Amount", "CGST", "SGST", "IGST", "Total GST"],

      ...report.gstBreakdown.map((item) => [
        item.gstRate,
        item.taxableAmount,
        item.cgst,
        item.sgst,
        item.igst,
        item.totalGST,
      ]),
    ];

    const csv =
      "\uFEFF" +
      rows
        .map((row) => row.map(csvCell).join(","))
        .join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      `StockFlow-Report-${report.startDate}-to-${report.endDate}.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    toast.success("Report exported successfully");
  };

  /* =========================================
     ADMIN ACCESS
  ========================================= */

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border bg-white p-12 text-center">

        <ShieldAlert
          size={55}
          className="mx-auto text-red-500"
        />

        <h2 className="mt-4 text-2xl font-bold">
          Access Restricted
        </h2>

        <p className="mt-2 text-slate-500">
          Only administrators can view financial reports.
        </p>

      </div>
    );
  }

  const summary = report?.summary;

  const statCards = summary
    ? [
        {
          title: "Total Billed Sales",
          value: currency(summary.totalSales),
          icon: IndianRupee,
          color: "bg-blue-100 text-blue-600",
        },
        {
          title: "Net Sales",
          value: currency(summary.netSales),
          icon: BarChart3,
          color: "bg-indigo-100 text-indigo-600",
        },
        {
          title: "Gross Profit",
          value: currency(summary.totalProfit),
          icon: TrendingUp,
          color: "bg-green-100 text-green-600",
        },
        {
          title: "Total Invoices",
          value: number(summary.totalInvoices),
          icon: Receipt,
          color: "bg-purple-100 text-purple-600",
        },
        {
          title: "Total GST",
          value: currency(summary.totalGST),
          icon: Percent,
          color: "bg-orange-100 text-orange-600",
        },
        {
          title: "Total Paid",
          value: currency(summary.totalPaid),
          icon: Wallet,
          color: "bg-emerald-100 text-emerald-600",
        },
        {
          title: "Outstanding Amount",
          value: currency(summary.totalDue),
          icon: Wallet,
          color: "bg-red-100 text-red-600",
        },
        {
          title: "Gross Profit Margin",
          value: `${summary.profitMargin.toFixed(2)}%`,
          icon: TrendingUp,
          color: "bg-cyan-100 text-cyan-600",
        },
      ]
    : [];

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Sales Reports
          </h1>

          <p className="mt-1 text-slate-500">
            Monitor sales, profits, GST and business performance
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              setRefreshKey((previous) => previous + 1)
            }
            className="flex items-center gap-2 rounded-xl border bg-white px-4 py-3 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            disabled={!report || loading}
            onClick={exportCSV}
            className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            <Download size={18} />
            Export CSV
          </button>

        </div>

      </div>

      {/* FILTERS */}

      <section className="rounded-2xl border bg-white p-5 shadow-sm">

        <h2 className="mb-4 flex items-center gap-2 font-bold">

          <CalendarDays size={20} />

          Report Period

        </h2>

        <div className="flex flex-wrap items-end gap-4">

          <label>
            <span className="mb-2 block text-sm font-medium">
              Period
            </span>

            <select
              value={period}
              onChange={(event) =>
                setPeriod(event.target.value as ReportPeriod)
              }
              className={inputStyle}
            >
              <option value="daily">Today</option>
              <option value="monthly">This Month</option>
              <option value="yearly">This Year</option>
              <option value="custom">Custom Range</option>
            </select>
          </label>

          {period === "custom" && (
            <>
              <label>
                <span className="mb-2 block text-sm font-medium">
                  Start Date
                </span>

                <input
                  type="date"
                  value={startDate}
                  max={endDate}
                  onChange={(event) =>
                    setStartDate(event.target.value)
                  }
                  className={inputStyle}
                />
              </label>

              <label>
                <span className="mb-2 block text-sm font-medium">
                  End Date
                </span>

                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(event) =>
                    setEndDate(event.target.value)
                  }
                  className={inputStyle}
                />
              </label>
            </>
          )}

          <button
            type="button"
            onClick={applyFilters}
            disabled={loading}
            className="rounded-xl bg-blue-600 px-6 py-2.5 font-semibold text-white disabled:opacity-50"
          >
            Apply Filter
          </button>

        </div>

        {report && (
          <p className="mt-4 text-sm text-slate-500">
            Showing report from {report.startDate} to {report.endDate}
            {" "}(IST)
          </p>
        )}

      </section>

      {/* LOADING AND ERROR */}

      {loading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border bg-white py-20">

          <Loader2
            size={36}
            className="animate-spin text-blue-600"
          />

          <p className="mt-3 text-slate-500">
            Generating report...
          </p>

        </div>
      )}

      {!loading && errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {errorMessage}
        </div>
      )}

      {!loading && report && summary && (
        <>

          {/* SUMMARY CARDS */}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {statCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.title}
                  className="rounded-2xl border bg-white p-5 shadow-sm"
                >

                  <div className="flex items-center justify-between gap-3">

                    <div className="min-w-0">

                      <p className="text-sm text-slate-500">
                        {card.title}
                      </p>

                      <h2 className="mt-2 break-words text-2xl font-bold">
                        {card.value}
                      </h2>

                    </div>

                    <div className={`rounded-xl p-3 ${card.color}`}>
                      <Icon size={24} />
                    </div>

                  </div>

                </div>
              );
            })}

          </div>

          {/* SALES CHARTS */}

          <div className="grid gap-6 xl:grid-cols-2">

            <section className="min-w-0 rounded-2xl border bg-white p-5 shadow-sm">

              <h2 className="mb-5 text-lg font-bold">
                Sales & Profit Trend
              </h2>

              {report.salesTrend.length === 0 ? (
                <p className="py-24 text-center text-slate-500">
                  No sales in this period
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={320}>

                  <LineChart data={report.salesTrend}>

                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis dataKey="date" fontSize={11} />

                    <YAxis fontSize={11} />

                    <Tooltip />

                    <Legend />

                    <Line
                      type="monotone"
                      dataKey="sales"
                      name="Billed Sales"
                      stroke="#2563eb"
                      strokeWidth={3}
                    />

                    <Line
                      type="monotone"
                      dataKey="profit"
                      name="Gross Profit"
                      stroke="#16a34a"
                      strokeWidth={3}
                    />

                  </LineChart>

                </ResponsiveContainer>
              )}

            </section>

            <section className="min-w-0 rounded-2xl border bg-white p-5 shadow-sm">

              <h2 className="mb-5 text-lg font-bold">
                Payment Breakdown
              </h2>

              {report.paymentBreakdown.length === 0 ? (
                <p className="py-24 text-center text-slate-500">
                  No payments recorded
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={320}>

                  <BarChart data={report.paymentBreakdown}>

                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis dataKey="method" fontSize={11} />

                    <YAxis fontSize={11} />

                    <Tooltip />

                    <Legend />

                    <Bar
                      dataKey="amount"
                      name="Paid"
                      fill="#16a34a"
                      radius={[5, 5, 0, 0]}
                    />

                    <Bar
                      dataKey="dueAmount"
                      name="Due"
                      fill="#f97316"
                      radius={[5, 5, 0, 0]}
                    />

                  </BarChart>

                </ResponsiveContainer>
              )}

            </section>

          </div>

          {/* TOP PRODUCTS */}

          <section className="rounded-2xl border bg-white shadow-sm">

            <div className="flex items-center gap-2 border-b p-5">

              <Package
                size={22}
                className="text-blue-600"
              />

              <h2 className="text-lg font-bold">
                Top 10 Products by Net Revenue
              </h2>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-sm">

                <thead className="bg-slate-50 text-slate-600">

                  <tr>
                    <th className="p-4 text-left">Rank</th>
                    <th className="p-4 text-left">Product</th>
                    <th className="p-4 text-left">SKU</th>
                    <th className="p-4 text-right">Quantity Sold</th>
                    <th className="p-4 text-right">Net Revenue</th>
                    <th className="p-4 text-right">GST</th>
                  </tr>

                </thead>

                <tbody>

                  {report.topProducts.map((item, index) => (
                    <tr
                      key={item.productId}
                      className="border-t hover:bg-slate-50"
                    >

                      <td className="p-4 font-bold text-blue-600">
                        #{index + 1}
                      </td>

                      <td className="p-4 font-medium">
                        {item.productName}
                      </td>

                      <td className="p-4 text-slate-500">
                        {item.sku}
                      </td>

                      <td className="p-4 text-right">
                        {number(item.quantity)} {item.unit}
                      </td>

                      <td className="p-4 text-right font-semibold text-green-700">
                        {currency(item.revenue)}
                      </td>

                      <td className="p-4 text-right">
                        {currency(item.gst)}
                      </td>

                    </tr>
                  ))}

                  {report.topProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-10 text-center text-slate-500"
                      >
                        No product sales found
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </section>

          {/* GST REPORT */}

          <section className="rounded-2xl border bg-white shadow-sm">

            <div className="border-b p-5">

              <h2 className="text-lg font-bold">
                GST Summary
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Tax breakdown by GST rate
              </p>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[700px] text-sm">

                <thead className="bg-slate-50">

                  <tr>
                    <th className="p-4 text-left">GST Rate</th>
                    <th className="p-4 text-right">Taxable Amount</th>
                    <th className="p-4 text-right">CGST</th>
                    <th className="p-4 text-right">SGST</th>
                    <th className="p-4 text-right">IGST</th>
                    <th className="p-4 text-right">Total GST</th>
                  </tr>

                </thead>

                <tbody>

                  {report.gstBreakdown.map((item) => (
                    <tr
                      key={item.gstRate}
                      className="border-t"
                    >

                      <td className="p-4 font-semibold">
                        {item.gstRate}%
                      </td>

                      <td className="p-4 text-right">
                        {currency(item.taxableAmount)}
                      </td>

                      <td className="p-4 text-right">
                        {currency(item.cgst)}
                      </td>

                      <td className="p-4 text-right">
                        {currency(item.sgst)}
                      </td>

                      <td className="p-4 text-right">
                        {currency(item.igst)}
                      </td>

                      <td className="p-4 text-right font-semibold">
                        {currency(item.totalGST)}
                      </td>

                    </tr>
                  ))}

                  {report.gstBreakdown.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-10 text-center text-slate-500"
                      >
                        No GST records found
                      </td>
                    </tr>
                  )}

                </tbody>

                <tfoot className="border-t bg-slate-100 font-bold">

                  <tr>

                    <td className="p-4">Total</td>

                    <td className="p-4 text-right">
                      {currency(summary.netSales)}
                    </td>

                    <td className="p-4 text-right">
                      {currency(summary.totalCGST)}
                    </td>

                    <td className="p-4 text-right">
                      {currency(summary.totalSGST)}
                    </td>

                    <td className="p-4 text-right">
                      {currency(summary.totalIGST)}
                    </td>

                    <td className="p-4 text-right">
                      {currency(summary.totalGST)}
                    </td>

                  </tr>

                </tfoot>

              </table>

            </div>

          </section>

          {/* ADDITIONAL SUMMARY */}

          <section className="rounded-2xl border bg-white p-5 shadow-sm">

            <h2 className="mb-5 text-lg font-bold">
              Additional Business Metrics
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">

              {[
                ["Total Product Cost", summary.totalCost],
                ["Total Discounts", summary.totalDiscount],
                ["Average Invoice Value", summary.averageInvoiceValue],
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="rounded-xl bg-slate-50 p-4"
                >

                  <p className="text-sm text-slate-500">
                    {label}
                  </p>

                  <p className="mt-2 text-xl font-bold">
                    {currency(Number(value))}
                  </p>

                </div>

              ))}

            </div>

          </section>

          <p className="text-xs text-slate-500">
            Reports include completed invoices only.
            Gross profit excludes operating expenses.
            Payment figures represent recorded payments
            on invoices in the selected period.
            GST summaries are for internal reporting,
            not statutory GST return filing.
          </p>

        </>
      )}

    </div>
  );
}