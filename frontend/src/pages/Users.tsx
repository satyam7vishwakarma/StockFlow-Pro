
import { useEffect, useState } from "react";
import {
  Users as UsersIcon,
  UserCheck,
  UserX,
  ShieldCheck,
  RefreshCw,
  Search,
  CheckCircle,
  Ban,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

interface UserAccount {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  isActive: boolean;
  createdAt: string;
}

export default function Users() {
  const { user } = useAuth();

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const isAdmin = user?.role === "admin";

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/auth/users");

      setUsers(response.data.users || []);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || "Failed to load users"
        : "Failed to load users";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void fetchUsers();
    }
  }, [isAdmin]);

  const updateStatus = async (account: UserAccount) => {
    if (!isAdmin || account.role === "admin" || updating) {
      return;
    }

    const nextStatus = !account.isActive;

    const confirmed = window.confirm(
      nextStatus
        ? `Approve access for ${account.name}?`
        : `Deactivate ${account.name}'s account?`
    );

    if (!confirmed) return;

    try {
      setUpdating(account._id);

      const response = await api.patch(
        `/auth/users/${account._id}/status`,
        {
          isActive: nextStatus,
        }
      );

      setUsers((previous) =>
        previous.map((item) =>
          item._id === account._id
            ? { ...item, ...response.data.user }
            : item
        )
      );

      toast.success(
        response.data.message || "Account updated"
      );
    } catch (err) {
      toast.error(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Update failed"
          : "Update failed"
      );
    } finally {
      setUpdating("");
    }
  };

  const activeUsers = users.filter(
    (item) => item.isActive
  ).length;

  const inactiveUsers = users.filter(
    (item) => !item.isActive
  ).length;

  const filteredUsers = users.filter((item) => {
    const keyword = search.trim().toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(keyword) ||
      item.email.toLowerCase().includes(keyword);

    const matchesFilter =
      filter === "all" ||
      (filter === "active" && item.isActive) ||
      (filter === "inactive" && !item.isActive) ||
      (filter === "admin" && item.role === "admin") ||
      (filter === "staff" && item.role === "staff");

    return matchesSearch && matchesFilter;
  });

  if (!isAdmin) {
    return (
      <div className="p-8 text-center">
        <ShieldCheck
          size={48}
          className="mx-auto text-red-500 mb-4"
        />
        <h2 className="text-xl font-bold">
          Access Denied
        </h2>
        <p className="text-slate-500 mt-2">
          Only administrators can manage users.
        </p>
      </div>
    );
  }

  const stats = [
    {
      label: "Total Users",
      value: users.length,
      icon: UsersIcon,
      color: "text-blue-600 bg-blue-100",
    },
    {
      label: "Active Accounts",
      value: activeUsers,
      icon: UserCheck,
      color: "text-green-600 bg-green-100",
    },
    {
      label: "Pending / Inactive",
      value: inactiveUsers,
      icon: UserX,
      color: "text-orange-600 bg-orange-100",
    },
  ];

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            User Management
          </h1>

          <p className="text-slate-500 mt-1">
            Manage staff accounts and registration approvals
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading || !!updating}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-slate-500">
                  {stat.label}
                </p>

                <h2 className="text-3xl font-bold text-slate-900 mt-2">
                  {loading || error ? "—" : stat.value}
                </h2>
              </div>

              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon size={24} />
              </div>

            </div>
          </div>
        ))}
      </div>

      {/* SECURITY INFORMATION */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

        <ShieldCheck
          size={24}
          className="text-blue-600 shrink-0"
        />

        <div>
          <h3 className="font-semibold text-blue-900">
            Account Approval System
          </h3>

          <p className="text-sm text-blue-700 mt-1">
            New staff accounts remain inactive until an
            administrator approves their access.
          </p>
        </div>

      </div>

      {/* USER TABLE */}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

        <div className="p-4 flex flex-col sm:flex-row gap-3">

          <div className="relative flex-1">

            <Search
              size={18}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 outline-none focus:border-blue-500"
            />

          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-4 py-3 outline-none"
          >
            <option value="all">All Users</option>
            <option value="active">Active</option>
            <option value="inactive">
              Pending / Inactive
            </option>
            <option value="admin">Administrators</option>
            <option value="staff">Staff</option>
          </select>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[800px] text-left">

            <thead className="bg-slate-50 text-slate-600 text-sm">
              <tr>
                <th className="px-5 py-4">User</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Registered</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-slate-500"
                  >
                    Loading users...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-red-600"
                  >
                    {error}
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-slate-500"
                  >
                    No users found
                  </td>
                </tr>
              ) : (
                filteredUsers.map((account) => (
                  <tr
                    key={account._id}
                    className="hover:bg-slate-50"
                  >

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">

                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                          {account.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-900">
                            {account.name}
                          </p>

                          <p className="text-sm text-slate-500">
                            {account.email}
                          </p>
                        </div>

                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          account.role === "admin"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {account.role.toUpperCase()}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          account.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {account.isActive
                          ? "Active"
                          : "Pending / Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {new Date(
                        account.createdAt
                      ).toLocaleDateString("en-IN")}
                    </td>

                    <td className="px-5 py-4">

                      {account.role === "admin" ? (
                        <span className="flex items-center gap-2 text-slate-500 text-sm">
                          <ShieldCheck size={17} />
                          Protected
                        </span>
                      ) : (
                        <button
                          onClick={() => updateStatus(account)}
                          disabled={!!updating}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50 ${
                            account.isActive
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-green-600 text-white hover:bg-green-700"
                          }`}
                        >
                          {updating === account._id ? (
                            <RefreshCw
                              size={16}
                              className="animate-spin"
                            />
                          ) : account.isActive ? (
                            <Ban size={16} />
                          ) : (
                            <CheckCircle size={16} />
                          )}

                          {account.isActive
                            ? "Deactivate"
                            : "Approve"}
                        </button>
                      )}

                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="border-t border-slate-200 p-4 text-sm text-slate-500">
          Showing {filteredUsers.length} of {users.length} loaded users
        </div>

      </div>

    </div>
  );
}
