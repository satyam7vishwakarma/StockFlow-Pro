import { useEffect, useState } from "react";

import {
  Layers,
  PackageCheck,
  PackageOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  FolderOpen,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import CategoryForm from "../components/CategoryForm";

import {
  getCategories,
  getCategoryStats,
  deleteCategory,
} from "../services/categoryService";

import type {
  Category,
  CategoryStats,
} from "../types/category";

const initialStats: CategoryStats = {
  totalCategories: 0,
  categoriesWithProducts: 0,
  emptyCategories: 0,
};

const categoryColors = [
  "bg-blue-100 text-blue-600",
  "bg-purple-100 text-purple-600",
  "bg-green-100 text-green-600",
  "bg-amber-100 text-amber-600",
  "bg-cyan-100 text-cyan-600",
  "bg-pink-100 text-pink-600",
];

export default function Categories() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [stats, setStats] =
    useState<CategoryStats>(initialStats);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [refresh, setRefresh] = useState(0);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  // Category Form States
  const [showForm, setShowForm] = useState(false);

  const [selectedCategory, setSelectedCategory] =
    useState<Category | null>(null);

  // Search Debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch Categories
  useEffect(() => {
    let cancelled = false;

    const fetchCategories = async () => {
      setLoading(true);
      setError(false);

      try {
        const response = await getCategories({
          search: debouncedSearch,
        });

        if (!cancelled) {
          setCategories(response.categories);
        }
      } catch {
        if (!cancelled) {
          setError(true);

          toast.error(
            "Failed to load categories"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchCategories();

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, refresh]);

  // Fetch Category Statistics
  useEffect(() => {
    let cancelled = false;

    getCategoryStats()
      .then((response) => {
        if (!cancelled) {
          setStats(response.stats);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error(
            "Failed to load category statistics"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  // Add Category
  const handleAdd = () => {
    if (!isAdmin) return;

    setSelectedCategory(null);
    setShowForm(true);
  };

  // Edit Category
  const handleEdit = (category: Category) => {
    if (!isAdmin) return;

    setSelectedCategory(category);
    setShowForm(true);
  };

  // Close Category Form
  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedCategory(null);
  };

  // Refresh After Save
  const handleFormSuccess = () => {
    setSearch("");
    setDebouncedSearch("");

    setRefresh((previous) => previous + 1);
  };

  // Delete Category
  const handleDelete = async (
    category: Category
  ) => {
    if (!isAdmin || deletingId) return;

    if ((category.productCount ?? 0) > 0) {
      toast.error(
        "Cannot delete category containing products"
      );

      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(category._id);

    try {
      await deleteCategory(category._id);

      toast.success(
        "Category deleted successfully"
      );

      setRefresh((previous) => previous + 1);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Failed to delete category"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Statistics Cards
  const statCards = [
    {
      title: "Total Categories",
      value: stats.totalCategories,
      icon: Layers,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Categories With Products",
      value: stats.categoriesWithProducts,
      icon: PackageCheck,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Empty Categories",
      value: stats.emptyCategories,
      icon: PackageOpen,
      color: "bg-amber-100 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Categories
          </h1>

          <p className="mt-1 text-slate-500">
            Organize and manage product categories
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
          >
            <Plus size={20} />
            Add Category
          </button>
        )}

      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >

              <div
                className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}
              >
                <Icon size={24} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>

              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                {card.value}
              </h2>

            </div>
          );
        })}

      </div>

      {/* Search Section */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

        <div className="relative min-w-52 flex-1">

          <Search
            size={20}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-11 pr-4 outline-none focus:border-blue-500"
          />

        </div>

        <button
          title="Refresh categories"
          aria-label="Refresh categories"
          onClick={() =>
            setRefresh((previous) => previous + 1)
          }
          className="rounded-xl border border-slate-200 p-3 text-slate-600 hover:bg-slate-100"
        >
          <RefreshCw size={19} />
        </button>

      </div>

      {/* Loading State */}
      {loading ? (

        <div className="flex flex-col items-center justify-center py-20">

          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <p className="mt-4 text-slate-500">
            Loading categories...
          </p>

        </div>

      ) : error ? (

        /* Error State */
        <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center">

          <p className="font-medium text-red-600">
            Unable to load categories
          </p>

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white"
          >
            Try Again
          </button>

        </div>

      ) : categories.length === 0 ? (

        /* Empty State */
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white py-20">

          <FolderOpen
            size={60}
            className="text-slate-300"
          />

          <h3 className="mt-4 text-lg font-semibold text-slate-700">
            No categories found
          </h3>

          <p className="mt-1 text-slate-500">
            {isAdmin
              ? "Add a category or change your search"
              : "Try changing your search"}
          </p>

          {isAdmin && (
            <button
              onClick={handleAdd}
              className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
            >
              <Plus size={18} />
              Add Category
            </button>
          )}

        </div>

      ) : (

        /* Category Cards */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

          {categories.map((category, index) => (

            <div
              key={category._id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >

              {/* Category Icon */}
              <div className="flex items-center justify-between">

                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                    categoryColors[
                      index % categoryColors.length
                    ]
                  }`}
                >
                  <Layers size={28} />
                </div>

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                  Active
                </span>

              </div>

              {/* Category Details */}
              <h2 className="mt-5 break-words text-xl font-bold text-slate-900">
                {category.name}
              </h2>

              <p className="mt-2 min-h-12 break-words text-sm leading-relaxed text-slate-500">
                {category.description ||
                  "No description available"}
              </p>

              {/* Product Count */}
              <div className="mt-5 rounded-xl bg-slate-50 p-4">

                <p className="text-sm text-slate-500">
                  Total Products
                </p>

                <h3 className="mt-1 text-2xl font-bold text-slate-900">
                  {category.productCount ?? 0}
                </h3>

              </div>

              {/* Card Footer */}
              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">

                <p className="min-w-0 truncate text-xs text-slate-400">
                  {category.slug}
                </p>

                {isAdmin && (

                  <div className="flex shrink-0 items-center gap-2">

                    {/* Edit Button */}
                    <button
                      title="Edit category"
                      aria-label="Edit category"
                      disabled={deletingId !== null}
                      onClick={() =>
                        handleEdit(category)
                      }
                      className="rounded-lg bg-blue-50 p-2.5 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
                    >
                      <Pencil size={18} />
                    </button>

                    {/* Delete Button */}
                    <button
                      title={
                        (category.productCount ?? 0) > 0
                          ? "Category contains products"
                          : "Delete category"
                      }
                      aria-label="Delete category"
                      disabled={
                        deletingId !== null ||
                        (category.productCount ?? 0) > 0
                      }
                      onClick={() =>
                        handleDelete(category)
                      }
                      className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {deletingId === category._id ? (
                        <RefreshCw
                          size={18}
                          className="animate-spin"
                        />
                      ) : (
                        <Trash2 size={18} />
                      )}
                    </button>

                  </div>

                )}

              </div>

            </div>

          ))}

        </div>

      )}

      {/* Total Categories */}
      {!loading && !error && (
        <p className="text-sm text-slate-500">
          Showing {categories.length} categories
        </p>
      )}

      {/* Add & Edit Category Modal */}
      {isAdmin && showForm && (
        <CategoryForm
          key={selectedCategory?._id || "new"}
          category={selectedCategory}
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
        />
      )}

    </div>
  );
}