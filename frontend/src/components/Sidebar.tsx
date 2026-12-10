
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Layers,
  Warehouse,
  Truck,
  Users,
  Receipt,
  BarChart3,
  Settings,
  X,
  Boxes,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const { user } = useAuth();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Products",
      path: "/products",
      icon: Package,
    },
    {
      name: "Categories",
      path: "/categories",
      icon: Layers,
    },
    {
      name: "Inventory",
      path: "/inventory",
      icon: Warehouse,
    },
    {
      name: "Suppliers",
      path: "/suppliers",
      icon: Truck,
      adminOnly: true,
    },
    {
      name: "Customers",
      path: "/customers",
      icon: Users,
    },
    {
      name: "Billing",
      path: "/billing",
      icon: Receipt,
    },
    {
      name: "Reports",
      path: "/reports",
      icon: BarChart3,
      adminOnly: true,
    },
    {
      name: "User Management",
      path: "/users",
      icon: ShieldCheck,
      adminOnly: true,
    },
    {
      name: "Settings",
      path: "/settings",
      icon: Settings,
    },
  ];

  const visibleItems = menuItems.filter(
    (item) => !item.adminOnly || user?.role === "admin"
  );

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        id="stockflow-sidebar"
        className={`
          fixed inset-y-0 left-0 z-50
          flex h-dvh w-64 flex-col
          bg-slate-950 text-white
          transition-transform duration-300
          lg:static lg:h-screen lg:shrink-0
          lg:translate-x-0
          ${
            isOpen
              ? "translate-x-0"
              : "-translate-x-full invisible lg:visible"
          }
        `}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5">
              <Boxes size={25} />
            </div>

            <div>
              <h1 className="text-lg font-bold">
                StockFlow
                <span className="text-blue-400"> Pro</span>
              </h1>

              <p className="text-xs text-slate-400">
                Inventory Management
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Main Menu
          </p>

          <div className="space-y-1.5">
            {visibleItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`
                  }
                >
                  <Icon size={20} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-900 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user?.name || "User"}
              </p>

              <p className="text-xs capitalize text-slate-400">
                {user?.role || "Staff"}
              </p>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-slate-500">
            StockFlow Pro v1.0
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
