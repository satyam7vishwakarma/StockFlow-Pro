import { useEffect, useState } from "react";

import {
  Receipt,
  Plus,
  Search,
  RefreshCw,
  Eye,
  IndianRupee,
  Wallet,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  History,
  Ban,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

import InvoiceForm from "../components/InvoiceForm";
import InvoiceView from "../components/InvoiceView";

import type {
  InvoiceAction,
} from "../components/InvoiceView";

import {
  getInvoices,
  getInvoiceStats,
  getInvoiceById,
} from "../services/invoiceService";

import type {
  Invoice,
  InvoiceStats,
} from "../types/invoice";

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
  }).format(value);
};

const inputStyle =
  "rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-blue-500";

const getPaymentStyle = (status: string) => {
  if (status === "PAID") {
    return "bg-green-100 text-green-700";
  }

  if (status === "PARTIAL") {
    return "bg-orange-100 text-orange-700";
  }

  if (status === "CANCELLED") {
    return "bg-slate-100 text-slate-600";
  }

  return "bg-red-100 text-red-700";
};

/* =========================================
   BILLING PAGE
========================================= */

export default function Billing() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [invoices, setInvoices] =
    useState<Invoice[]>([]);

  const [stats, setStats] =
    useState<InvoiceStats | null>(null);

  const [search, setSearch] =
    useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [paymentStatus, setPaymentStatus] =
    useState("");

  const [status, setStatus] =
    useState("");

  const [page, setPage] =
    useState(1);

  const [totalPages, setTotalPages] =
    useState(0);

  const [total, setTotal] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [statsLoading, setStatsLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [showForm, setShowForm] =
    useState(false);

  const [selectedInvoice, setSelectedInvoice] =
    useState<Invoice | null>(null);

  const [selectedAction, setSelectedAction] =
    useState<InvoiceAction>("view");

  const [viewLoading, setViewLoading] =
    useState<string | null>(null);

  const limit = 10;

  /* =========================================
     SEARCH DEBOUNCE
  ========================================= */

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);

  }, [search]);

  /* =========================================
     LOAD INVOICES
  ========================================= */

  useEffect(() => {
    let active = true;

    async function loadInvoices() {
      setLoading(true);
      setError("");

      try {
        const result = await getInvoices({
          search: debouncedSearch || undefined,
          paymentStatus: paymentStatus || undefined,
          status: status || undefined,
          page,
          limit,
        });

        if (!active) return;

        setInvoices(result.invoices);
        setTotal(result.pagination.total);
        setTotalPages(result.pagination.totalPages);

        if (
          page >
          Math.max(result.pagination.totalPages, 1)
        ) {
          setPage(
            Math.max(result.pagination.totalPages, 1)
          );
        }

      } catch (error) {
        if (!active) return;

        setInvoices([]);
        setTotal(0);
        setTotalPages(0);

        const message = axios.isAxiosError(error)
          ? error.response?.data?.message
          : undefined;

        setError(
          typeof message === "string"
            ? message
            : "Failed to load invoices"
        );

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (user) {
      void loadInvoices();
    } else {
      setInvoices([]);
      setLoading(false);
    }

    return () => {
      active = false;
    };

  }, [
    debouncedSearch,
    paymentStatus,
    status,
    page,
    refreshKey,
    user,
  ]);

  /* =========================================
     ADMIN STATISTICS
  ========================================= */

  useEffect(() => {
    let active = true;

    if (!isAdmin) {
      setStats(null);
      setStatsLoading(false);

      return;
    }

    async function loadStats() {
      setStatsLoading(true);

      try {
        const result = await getInvoiceStats();

        if (active) {
          setStats(result.stats);
        }

      } catch {
        if (active) {
          setStats(null);

          toast.error(
            "Failed to load billing statistics"
          );
        }

      } finally {
        if (active) {
          setStatsLoading(false);
        }
      }
    }

    void loadStats();

    return () => {
      active = false;
    };

  }, [isAdmin, refreshKey]);

  /* =========================================
     ACTIONS
  ========================================= */

  const refresh = () => {
    setRefreshKey(
      (previous) => previous + 1
    );
  };

  const handleInvoiceCreated = (
    invoice: Invoice
  ) => {
    setShowForm(false);
    setSelectedAction("view");
    setSelectedInvoice(invoice);
    setPage(1);

    refresh();
  };

  const handleInvoiceUpdated = (
    invoice: Invoice
  ) => {
    setSelectedInvoice(invoice);

    setInvoices((previous) =>
      previous.map((item) =>
        item._id === invoice._id
          ? invoice
          : item
      )
    );

    refresh();
  };

  const handleCloseInvoice = () => {
    setSelectedInvoice(null);
    setSelectedAction("view");

    refresh();
  };

  const handleViewInvoice = async (
    id: string,
    action: InvoiceAction = "view"
  ) => {
    if (viewLoading) return;

    if (action !== "view" && !isAdmin) {
      toast.error("Admin access required");

      return;
    }

    setViewLoading(id);

    try {
      const result = await getInvoiceById(id);

      const invoice = result.invoice;

      if (
        action === "payment" &&
        (
          invoice.status !== "COMPLETED" ||
          invoice.dueAmount <= 0
        )
      ) {
        toast.error(
          "This invoice has no collectible balance"
        );

        setSelectedAction("view");

      } else if (
        action === "cancel" &&
        (
          invoice.status !== "COMPLETED" ||
          invoice.paidAmount !== 0
        )
      ) {
        toast.error(
          "This invoice cannot be cancelled"
        );

        setSelectedAction("view");

      } else {
        setSelectedAction(action);
      }

      setSelectedInvoice(invoice);

    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Failed to load invoice"
      );

    } finally {
      setViewLoading(null);
    }
  };

  const statCards = [
    {
      title: "Total Invoices",

      value:
        stats?.totalInvoices.toLocaleString("en-IN") ??
        "Unavailable",

      icon: Receipt,

      color: "bg-blue-100 text-blue-600",
    },

    {
      title: "Total Billed Sales",

      value: currency(stats?.totalSales),

      icon: IndianRupee,

      color: "bg-green-100 text-green-600",
    },

    {
      title: "Gross Profit",

      value: currency(stats?.totalProfit),

      icon: TrendingUp,

      color: "bg-purple-100 text-purple-600",
    },

    {
      title: "Outstanding Amount",

      value: currency(stats?.totalDue),

      icon: Wallet,

      color: "bg-orange-100 text-orange-600",
    },
  ];

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-900">
            Billing & Invoices
          </h1>

          <p className="mt-1 text-slate-500">
            Manage invoices, GST, payments and sales
          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            disabled={loading}
            onClick={refresh}
            className="flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-slate-700 disabled:opacity-50"
          >

            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />

            Refresh

          </button>

          <button
            type="button"
            disabled={!user}
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >

            <Plus size={20} />

            New Invoice

          </button>

        </div>

      </div>

      {/* ADMIN STATISTICS */}

      {isAdmin && (

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {statCards.map((card) => {
            const Icon = card.icon;

            return (

              <div
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >

                <div className="flex items-center justify-between gap-3">

                  <div>

                    <p className="text-sm text-slate-500">
                      {card.title}
                    </p>

                    <h2 className="mt-2 text-2xl font-bold text-slate-900">

                      {statsLoading
                        ? "..."
                        : card.value}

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

      )}

      {!isAdmin && (

        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">

          You can create invoices and view invoices
          generated by your account. Payment collection
          and cancellation require admin access.

        </div>

      )}

      {/* INVOICE TABLE */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* FILTERS */}

        <div className="flex flex-wrap items-center gap-3 border-b p-5">

          <div className="relative min-w-[200px] flex-1">

            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="text"
              aria-label="Search invoices"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search invoice, customer or phone..."
              className={`w-full ${inputStyle} pl-10`}
            />

          </div>

          <select
            aria-label="Payment status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value);
              setPage(1);
            }}
            className={inputStyle}
          >

            <option value="">All Payments</option>
            <option value="PAID">Paid</option>
            <option value="PARTIAL">Partial</option>
            <option value="UNPAID">Unpaid</option>

          </select>

          <select
            aria-label="Invoice status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className={inputStyle}
          >

            <option value="">All Status</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>

          </select>

        </div>

        {/* TABLE CONTENT */}

        {loading ? (

          <div className="flex flex-col items-center justify-center gap-3 py-20">

            <Loader2
              size={32}
              className="animate-spin text-blue-600"
            />

            <p className="text-slate-500">
              Loading invoices...
            </p>

          </div>

        ) : error ? (

          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">

            <p>{error}</p>

            <button
              type="button"
              onClick={refresh}
              className="mt-3 rounded-lg border border-red-300 px-4 py-2"
            >
              Try Again
            </button>

          </div>

        ) : invoices.length === 0 ? (

          <div className="flex flex-col items-center py-20">

            <Receipt
              size={48}
              className="text-slate-300"
            />

            <h3 className="mt-4 text-lg font-semibold">
              No invoices found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Create an invoice or change your filters.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[1100px] text-sm">

              <thead className="bg-slate-50 text-slate-600">

                <tr>

                  <th className="p-4 text-left">
                    Invoice Number
                  </th>

                  <th className="p-4 text-left">
                    Customer
                  </th>

                  <th className="p-4 text-left">
                    Date
                  </th>

                  <th className="p-4 text-right">
                    Total
                  </th>

                  <th className="p-4 text-right">
                    Paid
                  </th>

                  <th className="p-4 text-right">
                    Due
                  </th>

                  <th className="p-4 text-center">
                    Payment
                  </th>

                  <th className="p-4 text-center">
                    Status
                  </th>

                  <th className="p-4 text-center">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {invoices.map((invoice) => {
                  const cancelled =
                    invoice.status === "CANCELLED";

                  const canCollect =
                    isAdmin &&
                    !cancelled &&
                    invoice.dueAmount > 0;

                  const canCancel =
                    isAdmin &&
                    !cancelled &&
                    invoice.paidAmount === 0;

                  const displayPaymentStatus =
                    cancelled
                      ? "CANCELLED"
                      : invoice.paymentStatus;

                  return (

                    <tr
                      key={invoice._id}
                      className={`border-t hover:bg-slate-50 ${
                        cancelled ? "bg-slate-50" : ""
                      }`}
                    >

                      <td className="p-4">

                        <p className="font-semibold text-blue-700">
                          {invoice.invoiceNumber}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {invoice.totalItems} items
                        </p>

                      </td>

                      <td className="p-4">

                        <p className="font-medium">
                          {invoice.customerName}
                        </p>

                        <p className="text-xs text-slate-500">
                          {invoice.customerPhone || "-"}
                        </p>

                      </td>

                      <td className="p-4 text-slate-600">

                        {new Date(
                          invoice.invoiceDate
                        ).toLocaleDateString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}

                      </td>

                      <td className="p-4 text-right font-semibold">

                        <span className={cancelled ? "text-slate-500 line-through" : ""}>
                          {currency(invoice.grandTotal)}
                        </span>

                        {cancelled && (

                          <p className="mt-1 text-xs text-slate-500">
                            Original total
                          </p>

                        )}

                      </td>

                      <td className="p-4 text-right font-medium text-green-700">
                        {currency(invoice.paidAmount)}
                      </td>

                      <td className="p-4 text-right font-medium text-red-600">

                        {currency(
                          cancelled
                            ? 0
                            : invoice.dueAmount
                        )}

                      </td>

                      <td className="p-4 text-center">

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          getPaymentStyle(displayPaymentStatus)
                        }`}>

                          {displayPaymentStatus}

                        </span>

                        <p className="mt-2 text-xs text-slate-500">
                          {invoice.paymentMethod.replaceAll("_", " ")}
                        </p>

                      </td>

                      <td className="p-4 text-center">

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          cancelled
                            ? "bg-red-100 text-red-700"
                            : "bg-green-100 text-green-700"
                        }`}>

                          {invoice.status}

                        </span>

                      </td>

                      {/* ACTION BUTTONS */}

                      <td className="p-4">

                        <div className="flex items-center justify-center gap-2">

                          <button
                            type="button"
                            title="View Invoice"
                            aria-label="View invoice"
                            disabled={Boolean(viewLoading)}
                            onClick={() =>
                              void handleViewInvoice(
                                invoice._id,
                                "view"
                              )
                            }
                            className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
                          >

                            {viewLoading === invoice._id ? (

                              <Loader2
                                size={18}
                                className="animate-spin"
                              />

                            ) : (

                              <Eye size={18} />

                            )}

                          </button>

                          {canCollect && (

                            <button
                              type="button"
                              title="Collect Payment"
                              aria-label="Collect payment"
                              disabled={Boolean(viewLoading)}
                              onClick={() =>
                                void handleViewInvoice(
                                  invoice._id,
                                  "payment"
                                )
                              }
                              className="rounded-lg bg-green-50 p-2 text-green-700 hover:bg-green-100 disabled:opacity-50"
                            >
                              <Wallet size={18} />
                            </button>

                          )}

                          {isAdmin && (

                            <button
                              type="button"
                              title="Payment History"
                              aria-label="Payment history"
                              disabled={Boolean(viewLoading)}
                              onClick={() =>
                                void handleViewInvoice(
                                  invoice._id,
                                  "history"
                                )
                              }
                              className="rounded-lg bg-purple-50 p-2 text-purple-700 hover:bg-purple-100 disabled:opacity-50"
                            >
                              <History size={18} />
                            </button>

                          )}

                          {canCancel && (

                            <button
                              type="button"
                              title="Cancel Invoice"
                              aria-label="Cancel invoice"
                              disabled={Boolean(viewLoading)}
                              onClick={() =>
                                void handleViewInvoice(
                                  invoice._id,
                                  "cancel"
                                )
                              }
                              className="rounded-lg bg-red-50 p-2 text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <Ban size={18} />
                            </button>

                          )}

                        </div>

                      </td>

                    </tr>

                  );
                })}

              </tbody>

            </table>

          </div>

        )}

        {/* PAGINATION */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t p-5">

          <p className="text-sm text-slate-500">

            Showing{" "}

            {total === 0
              ? 0
              : (page - 1) * limit + 1}

            {" "}to{" "}

            {Math.min(page * limit, total)}

            {" "}of {total} invoices

          </p>

          <div className="flex items-center gap-3">

            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1 || loading}
              onClick={() =>
                setPage((previous) => previous - 1)
              }
              className="rounded-lg border p-2 disabled:opacity-40"
            >
              <ChevronLeft size={20} />
            </button>

            <span className="text-sm font-medium">
              Page {page} of {Math.max(totalPages, 1)}
            </span>

            <button
              type="button"
              aria-label="Next page"
              disabled={
                page >= totalPages ||
                loading
              }
              onClick={() =>
                setPage((previous) => previous + 1)
              }
              className="rounded-lg border p-2 disabled:opacity-40"
            >
              <ChevronRight size={20} />
            </button>

          </div>

        </div>

      </section>

      {/* CREATE INVOICE MODAL */}

      {user && showForm && (

        <InvoiceForm
          onClose={() => setShowForm(false)}
          onSuccess={handleInvoiceCreated}
        />

      )}

      {/* INVOICE VIEW AND ACTION MODALS */}

      {user && selectedInvoice && (

        <InvoiceView
          key={selectedInvoice._id}
          invoice={selectedInvoice}
          initialAction={selectedAction}
          onClose={handleCloseInvoice}
          onUpdated={handleInvoiceUpdated}
        />

      )}

    </div>
  );
}