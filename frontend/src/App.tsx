
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";

import DashboardLayout from "./layouts/DashboardLayout";

/* =========================================
   IMPORT PAGES
========================================= */

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Suppliers from "./pages/Suppliers";
import Customers from "./pages/Customers";
import Inventory from "./pages/Inventory";
import Billing from "./pages/Billing";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Users from "./pages/Users";

/* =========================================
   MAIN APPLICATION
========================================= */

export default function App() {
  return (
    <BrowserRouter>

      <AuthProvider>

        <Toaster position="top-right" />

        <Routes>

          {/* DEFAULT ROUTE */}

          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          {/* PUBLIC ROUTES */}

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

          {/* PROTECTED ROUTES */}

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >

            {/* DASHBOARD */}

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            {/* PRODUCTS */}

            <Route
              path="/products"
              element={<Products />}
            />

            {/* CATEGORIES */}

            <Route
              path="/categories"
              element={<Categories />}
            />

            {/* INVENTORY */}

            <Route
              path="/inventory"
              element={<Inventory />}
            />

            {/* SUPPLIERS */}

            <Route
              path="/suppliers"
              element={<Suppliers />}
            />

            {/* CUSTOMERS */}

            <Route
              path="/customers"
              element={<Customers />}
            />

            {/* BILLING & GST INVOICES */}

            <Route
              path="/billing"
              element={<Billing />}
            />

            {/* SALES REPORTS */}

            <Route
              path="/reports"
              element={<Reports />}
            />

            {/* USER MANAGEMENT */}

            <Route
              path="/users"
              element={<Users />}
            />

            {/* SETTINGS */}

            <Route
              path="/settings"
              element={<Settings />}
            />

          </Route>

          {/* FALLBACK ROUTE */}

          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>

      </AuthProvider>

    </BrowserRouter>
  );
}
