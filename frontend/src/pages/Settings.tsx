import { useEffect, useState } from "react";

import {
  User,
  Mail,
  ShieldCheck,
  Building2,
  MapPin,
  Receipt,
  Settings as SettingsIcon,
  LogOut,
  Loader2,
  RefreshCw,
  Database,
  CheckCircle2,
  Info,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import {
  getBusinessInfo,
} from "../services/invoiceService";

import type {
  BusinessInfo,
} from "../types/invoice";

export default function Settings() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const isAdmin = user?.role === "admin";

  const [business, setBusiness] =
    useState<BusinessInfo | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  /* =========================================
     LOAD BUSINESS INFORMATION
  ========================================= */

  useEffect(() => {
    let active = true;

    async function loadBusiness() {
      setLoading(true);
      setError("");
      setBusiness(null);

      try {
        const response = await getBusinessInfo();

        if (active) {
          setBusiness(response.business);
        }
      } catch {
        if (active) {
          setError(
            "Unable to load business information."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadBusiness();

    return () => {
      active = false;
    };

  }, [refreshKey]);

  /* =========================================
     LOGOUT
  ========================================= */

  const handleLogout = () => {
    if (!window.confirm("Are you sure you want to logout?")) {
      return;
    }

    logout();

    navigate("/login", {
      replace: true,
    });
  };

  /* =========================================
     SETTINGS UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="flex items-center gap-3 text-3xl font-bold text-slate-900">

            <SettingsIcon size={30} />

            Settings

          </h1>

          <p className="mt-2 text-slate-500">
            View your account and business configuration
          </p>

        </div>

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

      </div>

      {/* ACCOUNT PROFILE */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <h2 className="mb-6 text-xl font-bold">
          Account Profile
        </h2>

        <div className="mb-8 flex flex-wrap items-center gap-5">

          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-3xl font-bold text-white">

            {user?.name?.charAt(0).toUpperCase() || "U"}

          </div>

          <div>

            <h3 className="text-2xl font-bold text-slate-900">
              {user?.name || "User"}
            </h3>

            <p className="mt-1 text-slate-500">
              {user?.email}
            </p>

            <span className={`mt-3 inline-block rounded-full px-4 py-1 text-xs font-semibold ${
              isAdmin
                ? "bg-purple-100 text-purple-700"
                : "bg-blue-100 text-blue-700"
            }`}>

              {isAdmin ? "Administrator" : "Staff Member"}

            </span>

          </div>

        </div>

        <div className="grid gap-4 md:grid-cols-2">

          <div className="rounded-xl bg-slate-50 p-4">

            <div className="flex items-center gap-2 text-sm text-slate-500">

              <User size={18} />

              Full Name

            </div>

            <p className="mt-2 font-semibold">
              {user?.name || "Unavailable"}
            </p>

          </div>

          <div className="rounded-xl bg-slate-50 p-4">

            <div className="flex items-center gap-2 text-sm text-slate-500">

              <Mail size={18} />

              Email Address

            </div>

            <p className="mt-2 break-all font-semibold">
              {user?.email || "Unavailable"}
            </p>

          </div>

          <div className="rounded-xl bg-slate-50 p-4">

            <div className="flex items-center gap-2 text-sm text-slate-500">

              <ShieldCheck size={18} />

              Account Role

            </div>

            <p className="mt-2 font-semibold capitalize">
              {user?.role || "Unavailable"}
            </p>

          </div>

          <div className="rounded-xl bg-slate-50 p-4">

            <div className="flex items-center gap-2 text-sm text-slate-500">

              <CheckCircle2 size={18} />

              Session Status

            </div>

            <p className="mt-2 font-semibold text-green-600">
              {user ? "Signed In" : "Unavailable"}
            </p>

          </div>

        </div>

      </section>

      {/* BUSINESS INFORMATION */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-6 flex items-center gap-3">

          <Building2
            size={26}
            className="text-blue-600"
          />

          <div>

            <h2 className="text-xl font-bold">
              Business Information
            </h2>

            <p className="text-sm text-slate-500">
              Business details used in invoices
            </p>

          </div>

        </div>

        {loading ? (

          <div className="flex justify-center py-12">

            <Loader2
              size={32}
              className="animate-spin text-blue-600"
            />

          </div>

        ) : error ? (

          <div className="rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </div>

        ) : business ? (

          <>

            <div className="grid gap-4 md:grid-cols-2">

              <div className="rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-2 text-sm text-slate-500">

                  <Building2 size={18} />

                  Business Name

                </div>

                <p className="mt-2 font-semibold">
                  {business.name}
                </p>

              </div>

              <div className="rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-2 text-sm text-slate-500">

                  <Receipt size={18} />

                  GSTIN

                </div>

                <p className="mt-2 font-semibold">
                  {business.gstin || "Not Configured"}
                </p>

              </div>

              <div className="rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-2 text-sm text-slate-500">

                  <MapPin size={18} />

                  Business Address

                </div>

                <p className="mt-2 font-semibold">
                  {business.address || "Not Configured"}
                </p>

              </div>

              <div className="rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-2 text-sm text-slate-500">

                  <MapPin size={18} />

                  Business State

                </div>

                <p className="mt-2 font-semibold">
                  {business.state}
                </p>

              </div>

            </div>

            {!business.gstin && (

              <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

                <Info
                  size={20}
                  className="shrink-0"
                />

                <p>
                  GSTIN is not configured. Invoices generated
                  with the current configuration are intended
                  for demonstration purposes.
                </p>

              </div>

            )}

            {isAdmin && (

              <div className="mt-5 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">

                Business information is managed through the
                backend environment configuration.
                Restart the backend after changing it.

              </div>

            )}

          </>

        ) : null}

      </section>

      {/* ROLE PERMISSIONS */}

      <section className="rounded-2xl border bg-white p-6 shadow-sm">

        <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">

          <ShieldCheck className="text-green-600" />

          Account Permissions

        </h2>

        <div className="space-y-3">

          {[
            {
              name: "View Products and Inventory",
              allowed: true,
            },
            {
              name: "Create Sales Invoices",
              allowed: true,
            },
            {
              name: "Manage Customers",
              allowed: true,
            },
            {
              name: "Manage Products and Categories",
              allowed: isAdmin,
            },
            {
              name: "Manage Suppliers",
              allowed: isAdmin,
            },
            {
              name: "Manage Stock Movements",
              allowed: isAdmin,
            },
            {
              name: "View Financial Reports",
              allowed: isAdmin,
            },
            {
              name: "View Purchase Costs and Profits",
              allowed: isAdmin,
            },
            {
              name: "Create Credit Sales",
              allowed: isAdmin,
            },
          ].map((permission) => (

            <div
              key={permission.name}
              className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4"
            >

              <span className="text-sm font-medium">
                {permission.name}
              </span>

              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                permission.allowed
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}>

                {permission.allowed
                  ? "Allowed"
                  : "Restricted"}

              </span>

            </div>

          ))}

        </div>

      </section>

      {/* SYSTEM INFORMATION */}

      <section className="rounded-2xl border bg-white p-6 shadow-sm">

        <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">

          <Database className="text-blue-600" />

          System Information

        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {[
            ["Application", "StockFlow Pro"],
            ["Version", "1.0.0"],
            ["Frontend", "React + TypeScript"],
            ["Backend", "Node.js + Express"],
            ["Database", "MongoDB"],
            ["Authentication", "JWT"],
            ["Currency", "INR (₹)"],
            ["Timezone", "Asia/Kolkata"],
            ["License", "Portfolio Project"],
          ].map(([label, value]) => (

            <div
              key={label}
              className="rounded-xl bg-slate-50 p-4"
            >

              <p className="text-sm text-slate-500">
                {label}
              </p>

              <p className="mt-2 font-semibold">
                {value}
              </p>

            </div>

          ))}

        </div>

      </section>

      {/* LOGOUT SECTION */}

      <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h2 className="text-xl font-bold text-red-600">
              Sign Out
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              End your current login session securely
            </p>

          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"
          >

            <LogOut size={18} />

            Logout

          </button>

        </div>

      </section>

      <p className="py-3 text-center text-sm text-slate-400">
        StockFlow Pro — Inventory & Billing Management System
      </p>

    </div>
  );
}