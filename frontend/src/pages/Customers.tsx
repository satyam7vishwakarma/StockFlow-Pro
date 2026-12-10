import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  UserX,
  IndianRupee,
  Wallet,
  ShoppingCart,
  Search,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import CustomerForm from "../components/CustomerForm";

import {
  getCustomers,
  getCustomerStats,
  deleteCustomer,
  restoreCustomer,
} from "../services/customerService";

import type {
  Customer,
  CustomerStats,
  CustomerType,
} from "../types/customer";

/* =========================================
   INITIAL STATISTICS
========================================= */

const initialStats: CustomerStats = {
  totalCustomers: 0,
  activeCustomers: 0,
  inactiveCustomers: 0,
  individualCustomers: 0,
  businessCustomers: 0,
  totalCreditLimit: 0,
  totalOutstanding: 0,
  totalPurchases: 0,
  totalOrders: 0,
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
   FINANCIAL DATA VALIDATION
========================================= */

const hasValidBalance = (
  customer: Customer
): boolean => {
  return (
    typeof customer.outstandingBalance === "number" &&
    Number.isFinite(customer.outstandingBalance)
  );
};

const canDeactivate = (
  customer: Customer
): boolean => {
  return (
    hasValidBalance(customer) &&
    customer.outstandingBalance === 0
  );
};

const getBalanceStyle = (
  balance?: number
): string => {
  if (
    typeof balance !== "number" ||
    !Number.isFinite(balance)
  ) {
    return "text-slate-500";
  }

  return balance > 0
    ? "text-red-600"
    : "text-green-600";
};

/* =========================================
   CUSTOMERS PAGE
========================================= */

export default function Customers() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [customers, setCustomers] =
    useState<Customer[]>([]);

  const [stats, setStats] =
    useState<CustomerStats>(initialStats);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(false);

  const [statsError, setStatsError] =
    useState(false);

  const [statsLoading, setStatsLoading] =
    useState(true);

  const [search, setSearch] =
    useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [customerType, setCustomerType] =
    useState<"all" | CustomerType>("all");

  const [page, setPage] =
    useState(1);

  const [totalPages, setTotalPages] =
    useState(1);

  const [total, setTotal] =
    useState(0);

  const [refresh, setRefresh] =
    useState(0);

  const [actionId, setActionId] =
    useState<string | null>(null);

  /* =========================================
     CUSTOMER FORM STATES
  ========================================= */

  const [showForm, setShowForm] =
    useState(false);

  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  /* =========================================
     SEARCH DEBOUNCE
  ========================================= */

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());

      setPage(1);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  /* =========================================
     FETCH CUSTOMERS
  ========================================= */

  useEffect(() => {
    let cancelled = false;

    async function loadCustomers() {
      setLoading(true);

      setError(false);

      try {
        const response = await getCustomers({
          search: debouncedSearch,
          status,
          customerType,
          page,
          limit: 10,
        });

        if (cancelled) return;

        setCustomers(response.customers);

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

          setCustomers([]);

          toast.error(
            "Failed to load customers"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCustomers();

    return () => {
      cancelled = true;
    };
  }, [
    debouncedSearch,
    status,
    customerType,
    page,
    refresh,
    isAdmin,
  ]);

  /* =========================================
     FETCH ADMIN STATISTICS
  ========================================= */

  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;

    async function loadStats() {
      setStatsLoading(true);

      setStatsError(false);

      try {
        const response =
          await getCustomerStats();

        if (!cancelled) {
          setStats(response.stats);
        }
      } catch {
        if (!cancelled) {
          setStats(initialStats);

          setStatsError(true);

          toast.error(
            "Failed to load customer statistics"
          );
        }
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
        }
      }
    }

    void loadStats();

    return () => {
      cancelled = true;
    };
  }, [isAdmin, refresh]);

  /* =========================================
     ADD CUSTOMER
  ========================================= */

  const handleAdd = () => {
    if (!user || actionId) return;

    setSelectedCustomer(null);

    setShowForm(true);
  };

  /* =========================================
     EDIT CUSTOMER
  ========================================= */

  const handleEdit = (
    customer: Customer
  ) => {
    if (!user || actionId) return;

    setSelectedCustomer(customer);

    setShowForm(true);
  };

  /* =========================================
     CLOSE CUSTOMER FORM
  ========================================= */

  const handleCloseForm = () => {
    setShowForm(false);

    setSelectedCustomer(null);
  };

  /* =========================================
     CUSTOMER FORM SUCCESS
  ========================================= */

  const handleFormSuccess = () => {
    if (!selectedCustomer) {
      setSearch("");

      setDebouncedSearch("");

      setStatus("all");

      setCustomerType("all");

      setPage(1);
    }

    setRefresh(
      (previous) => previous + 1
    );
  };

  /* =========================================
     ADMIN ONLY DEACTIVATE CUSTOMER
  ========================================= */

  const handleDelete = async (
    customer: Customer
  ) => {
    if (!isAdmin || actionId) return;

    if (!customer.isActive) return;

    if (!hasValidBalance(customer)) {
      toast.error(
        "Outstanding balance is unavailable. Refresh the customer list."
      );

      return;
    }

    if (!canDeactivate(customer)) {
      toast.error(
        "Cannot deactivate customer with a non-zero outstanding balance"
      );

      return;
    }

    const confirmed = window.confirm(
      `Deactivate "${customer.name}"?`
    );

    if (!confirmed) return;

    setActionId(customer._id);

    try {
      const response =
        await deleteCustomer(customer._id);

      toast.success(response.message);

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
          : "Failed to deactivate customer"
      );
    } finally {
      setActionId(null);
    }
  };

  /* =========================================
     ADMIN ONLY RESTORE CUSTOMER
  ========================================= */

  const handleRestore = async (
    customer: Customer
  ) => {
    if (!isAdmin || actionId) return;

    if (customer.isActive) return;

    const confirmed = window.confirm(
      `Restore "${customer.name}"?`
    );

    if (!confirmed) return;

    setActionId(customer._id);

    try {
      const response =
        await restoreCustomer(customer._id);

      toast.success(response.message);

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
          : "Failed to restore customer"
      );
    } finally {
      setActionId(null);
    }
  };

  /* =========================================
     ADMIN ONLY STATISTICS CARDS
  ========================================= */

  const statCards = isAdmin
    ? [
        {
          title: "Total Customers",
          value: stats.totalCustomers,
          icon: Users,
          color: "bg-blue-100 text-blue-600",
        },
        {
          title: "Active Customers",
          value: stats.activeCustomers,
          icon: UserCheck,
          color: "bg-green-100 text-green-600",
        },
        {
          title: "Inactive Customers",
          value: stats.inactiveCustomers,
          icon: UserX,
          color: "bg-red-100 text-red-600",
        },
        {
          title: "Total Credit Limit",
          value: currency(
            stats.totalCreditLimit
          ),
          icon: IndianRupee,
          color: "bg-purple-100 text-purple-600",
        },
        {
          title: "Outstanding Balance",
          value: currency(
            stats.totalOutstanding
          ),
          icon: Wallet,
          color: "bg-orange-100 text-orange-600",
        },
        {
          title: "Total Purchases",
          value: currency(
            stats.totalPurchases
          ),
          icon: ShoppingCart,
          color: "bg-cyan-100 text-cyan-600",
        },
      ]
    : [];

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-900">
            Customers
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Manage customers and business relationships"
              : "Manage customer contact information"}
          </p>

        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={
            actionId !== null || !user
          }
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
        >

          <Plus size={20} />

          Add Customer

        </button>

      </div>

      {/* ADMIN STATISTICS */}

      {isAdmin && (

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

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
                        : statsError
                          ? "Unavailable"
                          : card.value}

                    </h2>

                  </div>

                  <div
                    className={`rounded-xl p-3 ${card.color}`}
                  >

                    <Icon size={25} />

                  </div>

                </div>

              </div>

            );
          })}

        </div>

      )}

      {/* SEARCH AND FILTERS */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

        <div className="flex flex-col gap-3 lg:flex-row">

          {/* SEARCH */}

          <div className="relative flex-1">

            <Search
              size={20}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              aria-label="Search customers"
              placeholder="Search name, code, phone, city..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-4 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

          </div>

          {/* CUSTOMER TYPE FILTER */}

          <select
            aria-label="Filter customer type"
            value={customerType}
            onChange={(event) => {
              setCustomerType(
                event.target.value as
                  "all" | CustomerType
              );

              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          >

            <option value="all">
              All Customer Types
            </option>

            <option value="Individual">
              Individual
            </option>

            <option value="Business">
              Business
            </option>

          </select>

          {/* CUSTOMER STATUS FILTER */}

          <select
            aria-label="Filter customer status"
            value={status}
            onChange={(event) => {
              setStatus(
                event.target.value as
                  | "all"
                  | "active"
                  | "inactive"
              );

              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          >

            <option value="all">
              All Status
            </option>

            <option value="active">
              Active
            </option>

            <option value="inactive">
              Inactive
            </option>

          </select>

          {/* REFRESH BUTTON */}

          <button
            type="button"
            aria-label="Refresh customers"
            title="Refresh customers"
            onClick={() =>
              setRefresh(
                (previous) => previous + 1
              )
            }
            disabled={loading}
            className="flex items-center justify-center rounded-xl border border-slate-300 p-3 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >

            <RefreshCw
              size={20}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />

          </button>

        </div>

      </div>

      {/* CUSTOMER TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* LOADING STATE */}

        {loading ? (

          <div className="flex flex-col items-center justify-center py-20">

            <RefreshCw
              size={32}
              className="animate-spin text-blue-600"
            />

            <p className="mt-4 text-slate-500">
              Loading customers...
            </p>

          </div>

        ) : error ? (

          /* ERROR STATE */

          <div className="py-20 text-center">

            <p className="font-medium text-red-600">
              Failed to load customers
            </p>

            <button
              type="button"
              onClick={() =>
                setRefresh(
                  (previous) => previous + 1
                )
              }
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-white hover:bg-blue-700"
            >

              Try Again

            </button>

          </div>

        ) : customers.length === 0 ? (

          /* EMPTY STATE */

          <div className="flex flex-col items-center py-20">

            <div className="rounded-full bg-slate-100 p-5">

              <Users
                size={40}
                className="text-slate-400"
              />

            </div>

            <h3 className="mt-4 text-lg font-semibold text-slate-800">
              No Customers Found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Add a customer or change your search filters.
            </p>

            <button
              type="button"
              onClick={handleAdd}
              disabled={
                !user || actionId !== null
              }
              className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
            >

              <Plus size={18} />

              Add Customer

            </button>

          </div>

        ) : (

          /* CUSTOMERS TABLE */

          <div className="overflow-x-auto">

            <table
              className={`w-full text-left ${
                isAdmin
                  ? "min-w-[1100px]"
                  : "min-w-[850px]"
              }`}
            >

              {/* TABLE HEADER */}

              <thead className="border-b border-slate-200 bg-slate-50">

                <tr className="text-sm text-slate-600">

                  <th className="px-6 py-4 font-semibold">
                    Customer
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Type
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Contact Details
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Location
                  </th>

                  {/* ADMIN ONLY FINANCIAL COLUMNS */}

                  {isAdmin && (

                    <>

                      <th className="px-6 py-4 font-semibold">
                        Credit Limit
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Outstanding
                      </th>

                    </>

                  )}

                  <th className="px-6 py-4 font-semibold">
                    Status
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Actions
                  </th>

                </tr>

              </thead>

              {/* TABLE BODY */}

              <tbody className="divide-y divide-slate-100">

                {customers.map((customer) => (

                  <tr
                    key={customer._id}
                    className="transition hover:bg-slate-50"
                  >

                    {/* CUSTOMER NAME */}

                    <td className="px-6 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 font-bold text-blue-600">

                          {customer.name
                            .slice(0, 2)
                            .toUpperCase()}

                        </div>

                        <div>

                          <p className="font-semibold text-slate-800">
                            {customer.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {customer.customerCode}
                          </p>

                          {customer.companyName && (

                            <p className="mt-1 text-xs text-slate-500">
                              {customer.companyName}
                            </p>

                          )}

                        </div>

                      </div>

                    </td>

                    {/* CUSTOMER TYPE */}

                    <td className="px-6 py-4">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          customer.customerType ===
                          "Business"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >

                        {customer.customerType}

                      </span>

                    </td>

                    {/* CONTACT DETAILS */}

                    <td className="px-6 py-4">

                      <div className="space-y-2 text-sm text-slate-600">

                        <div className="flex items-center gap-2">

                          <Phone size={15} />

                          {customer.phone}

                        </div>

                        {customer.email && (

                          <div className="flex items-center gap-2">

                            <Mail size={15} />

                            {customer.email}

                          </div>

                        )}

                      </div>

                    </td>

                    {/* LOCATION */}

                    <td className="px-6 py-4">

                      <div className="flex items-center gap-2 text-sm text-slate-600">

                        <MapPin size={16} />

                        {[
                          customer.billingAddress?.city,
                          customer.billingAddress?.state,
                        ]
                          .filter(Boolean)
                          .join(", ") ||
                          "Not specified"}

                      </div>

                    </td>

                    {/* ADMIN ONLY FINANCIAL DETAILS */}

                    {isAdmin && (

                      <>

                        {/* CREDIT LIMIT */}

                        <td className="px-6 py-4 font-semibold text-slate-800">

                          {currency(
                            customer.creditLimit
                          )}

                        </td>

                        {/* OUTSTANDING BALANCE */}

                        <td className="px-6 py-4">

                          <span
                            className={`font-semibold ${getBalanceStyle(
                              customer.outstandingBalance
                            )}`}
                          >

                            {currency(
                              customer.outstandingBalance
                            )}

                          </span>

                        </td>

                      </>

                    )}

                    {/* CUSTOMER STATUS */}

                    <td className="px-6 py-4">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          customer.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >

                        {customer.isActive
                          ? "Active"
                          : "Inactive"}

                      </span>

                    </td>

                    {/* ACTION BUTTONS */}

                    <td className="px-6 py-4">

                      <div className="flex items-center gap-2">

                        {/* ADMIN AND STAFF EDIT */}

                        <button
                          type="button"
                          title="Edit customer"
                          aria-label={`Edit ${customer.name}`}
                          disabled={
                            actionId !== null ||
                            !user
                          }
                          onClick={() =>
                            handleEdit(customer)
                          }
                          className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
                        >

                          <Pencil size={18} />

                        </button>

                        {/* ADMIN ONLY ACTIONS */}

                        {isAdmin && (

                          customer.isActive ? (

                            /* DEACTIVATE CUSTOMER */

                            <button
                              type="button"
                              title={
                                !hasValidBalance(customer)
                                  ? "Outstanding balance unavailable. Refresh customer list."
                                  : !canDeactivate(customer)
                                    ? "Customer has a non-zero outstanding balance"
                                    : "Deactivate customer"
                              }
                              aria-label={`Deactivate ${customer.name}`}
                              disabled={
                                actionId !== null ||
                                !canDeactivate(customer)
                              }
                              onClick={() =>
                                void handleDelete(customer)
                              }
                              className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >

                              {actionId === customer._id ? (

                                <RefreshCw
                                  size={18}
                                  className="animate-spin"
                                />

                              ) : (

                                <Trash2 size={18} />

                              )}

                            </button>

                          ) : (

                            /* RESTORE CUSTOMER */

                            <button
                              type="button"
                              title="Restore customer"
                              aria-label={`Restore ${customer.name}`}
                              disabled={
                                actionId !== null
                              }
                              onClick={() =>
                                void handleRestore(customer)
                              }
                              className="rounded-lg bg-green-50 p-2 text-green-600 hover:bg-green-100 disabled:opacity-50"
                            >

                              {actionId === customer._id ? (

                                <RefreshCw
                                  size={18}
                                  className="animate-spin"
                                />

                              ) : (

                                <RotateCcw size={18} />

                              )}

                            </button>

                          )

                        )}

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* PAGINATION */}

        {!loading && !error && (

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 px-6 py-4">

            <p className="text-sm text-slate-500">

              Showing {customers.length} of{" "}
              {total} customers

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

      </div>

      {/* =========================================
          CUSTOMER FORM MODAL
      ========================================= */}

      {user && showForm && (

        <CustomerForm
          key={
            selectedCustomer?._id || "new"
          }
          customer={selectedCustomer}
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
        />

      )}

    </div>
  );
}