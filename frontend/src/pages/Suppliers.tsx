import { useEffect, useState } from "react";

import {
  Truck,
  CheckCircle,
  UserX,
  IndianRupee,
  Search,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import SupplierForm from "../components/SupplierForm";

import {
  getSuppliers,
  getSupplierStats,
  deleteSupplier,
  restoreSupplier,
} from "../services/supplierService";

import type {
  Supplier,
  SupplierStats,
} from "../types/supplier";

/* =========================================
   INITIAL STATISTICS
========================================= */

const initialStats: SupplierStats = {
  totalSuppliers: 0,
  activeSuppliers: 0,
  inactiveSuppliers: 0,
  totalCreditLimit: 0,
};

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

/* =========================================
   SUPPLIERS PAGE
========================================= */

export default function Suppliers() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [suppliers, setSuppliers] =
    useState<Supplier[]>([]);

  const [stats, setStats] =
    useState<SupplierStats>(initialStats);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);

  const [total, setTotal] = useState(0);

  const [refresh, setRefresh] = useState(0);

  const [actionId, setActionId] =
    useState<string | null>(null);

  /* =========================================
     SUPPLIER FORM STATES
  ========================================= */

  const [showForm, setShowForm] = useState(false);

  const [selectedSupplier, setSelectedSupplier] =
    useState<Supplier | null>(null);

  /* =========================================
     SEARCH DEBOUNCE
  ========================================= */

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  /* =========================================
     FETCH SUPPLIERS
  ========================================= */

  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;

    const fetchSuppliers = async () => {
      try {
        setLoading(true);
        setError(false);

        const response = await getSuppliers({
          search: debouncedSearch,
          status,
          page,
          limit: 10,
        });

        if (cancelled) return;

        setSuppliers(response.suppliers);

        setTotal(response.pagination.total);

        const pages = Math.max(
          1,
          response.pagination.totalPages
        );

        setTotalPages(pages);

        if (page > pages) {
          setPage(pages);
        }
      } catch (err) {
        if (cancelled) return;

        console.error(err);

        setError(true);

        toast.error("Failed to load suppliers");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchSuppliers();

    return () => {
      cancelled = true;
    };
  }, [
    isAdmin,
    debouncedSearch,
    status,
    page,
    refresh,
  ]);

  /* =========================================
     FETCH STATISTICS
  ========================================= */

  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;

    const fetchStats = async () => {
      try {
        const response = await getSupplierStats();

        if (!cancelled) {
          setStats(response.stats);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err);

          toast.error(
            "Failed to load supplier statistics"
          );
        }
      }
    };

    fetchStats();

    return () => {
      cancelled = true;
    };
  }, [isAdmin, refresh]);

  /* =========================================
     ADD SUPPLIER
  ========================================= */

  const handleAdd = () => {
    if (!isAdmin || actionId) return;

    setSelectedSupplier(null);
    setShowForm(true);
  };

  /* =========================================
     EDIT SUPPLIER
  ========================================= */

  const handleEdit = (supplier: Supplier) => {
    if (!isAdmin || actionId) return;

    setSelectedSupplier(supplier);
    setShowForm(true);
  };

  /* =========================================
     CLOSE SUPPLIER FORM
  ========================================= */

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedSupplier(null);
  };

  /* =========================================
     FORM SUCCESS
  ========================================= */

  const handleFormSuccess = () => {
    // Reset filters when creating a new supplier
    if (!selectedSupplier) {
      setSearch("");
      setDebouncedSearch("");
      setStatus("all");
      setPage(1);
    }

    // Refresh suppliers and statistics
    setRefresh((previous) => previous + 1);
  };

  /* =========================================
     DEACTIVATE SUPPLIER
  ========================================= */

  const handleDelete = async (
    supplier: Supplier
  ) => {
    if (!isAdmin || actionId) return;

    const confirmed = window.confirm(
      `Deactivate "${supplier.name}"?`
    );

    if (!confirmed) return;

    try {
      setActionId(supplier._id);

      const response = await deleteSupplier(
        supplier._id
      );

      toast.success(response.message);

      setRefresh((previous) => previous + 1);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        toast.error(
          err.response?.data?.message ||
            "Failed to deactivate supplier"
        );
      } else {
        toast.error("Failed to deactivate supplier");
      }
    } finally {
      setActionId(null);
    }
  };

  /* =========================================
     RESTORE SUPPLIER
  ========================================= */

  const handleRestore = async (
    supplier: Supplier
  ) => {
    if (!isAdmin || actionId) return;

    const confirmed = window.confirm(
      `Restore "${supplier.name}"?`
    );

    if (!confirmed) return;

    try {
      setActionId(supplier._id);

      const response = await restoreSupplier(
        supplier._id
      );

      toast.success(response.message);

      setRefresh((previous) => previous + 1);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        toast.error(
          err.response?.data?.message ||
            "Failed to restore supplier"
        );
      } else {
        toast.error("Failed to restore supplier");
      }
    } finally {
      setActionId(null);
    }
  };

  /* =========================================
     STAT CARDS
  ========================================= */

  const statCards = [
    {
      title: "Total Suppliers",
      value: stats.totalSuppliers,
      icon: Truck,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Active Suppliers",
      value: stats.activeSuppliers,
      icon: CheckCircle,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Inactive Suppliers",
      value: stats.inactiveSuppliers,
      icon: UserX,
      color: "bg-red-100 text-red-600",
    },
    {
      title: "Total Credit Limit",
      value: currency(stats.totalCreditLimit),
      icon: IndianRupee,
      color: "bg-purple-100 text-purple-600",
    },
  ];

  /* =========================================
     ADMIN ACCESS CONTROL
  ========================================= */

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">

        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">

          <ShieldAlert
            size={60}
            className="mx-auto mb-4 text-red-500"
          />

          <h2 className="text-2xl font-bold text-slate-800">
            Access Denied
          </h2>

          <p className="mt-2 text-slate-500">
            Only administrators can manage suppliers.
          </p>

        </div>

      </div>
    );
  }

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-800">
            Suppliers
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your suppliers and business partners
          </p>

        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={actionId !== null}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={20} />
          Add Supplier
        </button>

      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >

              <div
                className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}
              >
                <Icon size={24} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>

              <h2 className="mt-2 text-2xl font-bold text-slate-800">
                {card.value}
              </h2>

            </div>
          );
        })}

      </div>

      {/* SEARCH AND FILTERS */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

        <div className="flex flex-col gap-3 md:flex-row">

          <div className="relative flex-1">

            <Search
              size={20}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search name, code, phone, city..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

          </div>

          <select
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
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            type="button"
            title="Refresh suppliers"
            aria-label="Refresh suppliers"
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            className="flex items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-slate-600 transition hover:bg-slate-50"
          >
            <RefreshCw
              size={20}
              className={loading ? "animate-spin" : ""}
            />
          </button>

        </div>

      </div>

      {/* SUPPLIER TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {loading ? (

          <div className="flex min-h-64 flex-col items-center justify-center">

            <RefreshCw
              size={36}
              className="animate-spin text-blue-600"
            />

            <p className="mt-3 text-slate-500">
              Loading suppliers...
            </p>

          </div>

        ) : error ? (

          <div className="p-12 text-center">

            <p className="font-medium text-red-600">
              Failed to load suppliers
            </p>

            <button
              type="button"
              onClick={() =>
                setRefresh((previous) => previous + 1)
              }
              className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
            >
              Try Again
            </button>

          </div>

        ) : suppliers.length === 0 ? (

          <div className="flex min-h-64 flex-col items-center justify-center p-6 text-center">

            <Truck
              size={56}
              className="mb-4 text-slate-300"
            />

            <h3 className="text-lg font-semibold text-slate-700">
              No suppliers found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Add a supplier or change your search filters.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[1000px] text-left">

              <thead className="border-b border-slate-200 bg-slate-50">

                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">

                  <th className="px-5 py-4">
                    Supplier
                  </th>

                  <th className="px-5 py-4">
                    Contact Details
                  </th>

                  <th className="px-5 py-4">
                    Location
                  </th>

                  <th className="px-5 py-4">
                    Payment Terms
                  </th>

                  <th className="px-5 py-4">
                    Credit Limit
                  </th>

                  <th className="px-5 py-4">
                    Status
                  </th>

                  <th className="px-5 py-4 text-center">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {suppliers.map((supplier) => (

                  <tr
                    key={supplier._id}
                    className="transition hover:bg-slate-50"
                  >

                    {/* SUPPLIER INFORMATION */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">

                          <Truck size={22} />

                        </div>

                        <div>

                          <p className="font-semibold text-slate-800">
                            {supplier.name}
                          </p>

                          <p className="text-xs text-slate-500">
                            {supplier.supplierCode}
                          </p>

                          {supplier.companyName && (
                            <p className="mt-1 text-xs text-slate-400">
                              {supplier.companyName}
                            </p>
                          )}

                        </div>

                      </div>

                    </td>

                    {/* CONTACT DETAILS */}

                    <td className="px-5 py-4">

                      <p className="mb-1 text-sm font-medium text-slate-700">
                        {supplier.contactPerson || "—"}
                      </p>

                      <div className="flex items-center gap-2 text-xs text-slate-500">

                        <Phone size={13} />

                        {supplier.phone}

                      </div>

                      {supplier.email && (

                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">

                          <Mail size={13} />

                          {supplier.email}

                        </div>

                      )}

                    </td>

                    {/* LOCATION */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-2 text-sm text-slate-600">

                        <MapPin
                          size={16}
                          className="shrink-0 text-slate-400"
                        />

                        {[
                          supplier.address?.city,
                          supplier.address?.state,
                        ]
                          .filter(Boolean)
                          .join(", ") || "—"}

                      </div>

                    </td>

                    {/* PAYMENT TERMS */}

                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">

                      {supplier.paymentTerms}

                    </td>

                    {/* CREDIT LIMIT */}

                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-800">

                      {currency(supplier.creditLimit)}

                    </td>

                    {/* STATUS */}

                    <td className="px-5 py-4">

                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          supplier.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {supplier.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>

                    </td>

                    {/* ACTIONS */}

                    <td className="px-5 py-4">

                      <div className="flex items-center justify-center gap-2">

                        {/* EDIT SUPPLIER */}

                        <button
                          type="button"
                          title="Edit supplier"
                          aria-label={`Edit ${supplier.name}`}
                          disabled={actionId !== null}
                          onClick={() =>
                            handleEdit(supplier)
                          }
                          className="rounded-lg bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100 disabled:opacity-50"
                        >
                          <Pencil size={17} />
                        </button>

                        {/* DEACTIVATE OR RESTORE */}

                        {supplier.isActive ? (

                          <button
                            type="button"
                            title="Deactivate supplier"
                            aria-label={`Deactivate ${supplier.name}`}
                            disabled={actionId !== null}
                            onClick={() =>
                              handleDelete(supplier)
                            }
                            className="rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                          >

                            {actionId === supplier._id ? (
                              <RefreshCw
                                size={17}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={17} />
                            )}

                          </button>

                        ) : (

                          <button
                            type="button"
                            title="Restore supplier"
                            aria-label={`Restore ${supplier.name}`}
                            disabled={actionId !== null}
                            onClick={() =>
                              handleRestore(supplier)
                            }
                            className="rounded-lg bg-green-50 p-2 text-green-600 transition hover:bg-green-100 disabled:opacity-50"
                          >

                            {actionId === supplier._id ? (
                              <RefreshCw
                                size={17}
                                className="animate-spin"
                              />
                            ) : (
                              <RotateCcw size={17} />
                            )}

                          </button>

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

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 px-5 py-4">

            <p className="text-sm text-slate-500">

              Showing {suppliers.length} of {total} suppliers

            </p>

            <div className="flex items-center gap-3">

              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="text-sm font-medium text-slate-700">

                Page {page} of {totalPages}

              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>

            </div>

          </div>

        )}

      </div>

      {/* =========================================
          ADD & EDIT SUPPLIER MODAL
      ========================================= */}

      {isAdmin && showForm && (

        <SupplierForm
          key={selectedSupplier?._id || "new"}
          supplier={selectedSupplier}
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
        />

      )}

    </div>
  );
}