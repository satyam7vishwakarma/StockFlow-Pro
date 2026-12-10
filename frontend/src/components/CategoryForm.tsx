import { useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  Save,
  Loader2,
  Layers,
  Lock,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import {
  createCategory,
  updateCategory,
} from "../services/categoryService";

import type {
  Category,
  CategoryFormData,
} from "../types/category";

interface CategoryFormProps {
  category?: Category | null;
  onClose: () => void;
  onSuccess: () => void;
}

const inputStyle =
  "w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:cursor-not-allowed";

const labelStyle =
  "mb-2 block text-sm font-medium text-slate-700";

export default function CategoryForm({
  category,
  onClose,
  onSuccess,
}: CategoryFormProps) {
  const isEditing = Boolean(category);

  const hasProducts =
    (category?.productCount ?? 0) > 0;

  const [loading, setLoading] = useState(false);

  const [formData, setFormData] =
    useState<CategoryFormData>({
      name: category?.name ?? "",
      description: category?.description ?? "",
      image: category?.image ?? "",
    });

  // Handle Input Changes
  const handleChange = (
    field: keyof CategoryFormData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Generate Slug Preview
  const slug = formData.name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  // Submit Form
  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (loading) return;

    if (!formData.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    if (!slug) {
      toast.error("Enter a valid category name");
      return;
    }

    if (formData.name.trim().length > 100) {
      toast.error(
        "Category name cannot exceed 100 characters"
      );
      return;
    }

    if (formData.description.length > 1000) {
      toast.error(
        "Description cannot exceed 1000 characters"
      );
      return;
    }

    setLoading(true);

    try {
      const data: CategoryFormData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        image: formData.image.trim(),
      };

      if (category) {
        await updateCategory(category._id, data);

        toast.success(
          "Category updated successfully"
        );
      } else {
        await createCategory(data);

        toast.success(
          "Category created successfully"
        );
      }

      onSuccess();
      onClose();
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-form-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-6">

          <div className="flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <Layers size={25} />
            </div>

            <div>
              <h2
                id="category-form-title"
                className="text-xl font-bold text-slate-900"
              >
                {isEditing
                  ? "Edit Category"
                  : "Add New Category"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage category information
              </p>
            </div>

          </div>

          <button
            type="button"
            aria-label="Close category form"
            disabled={loading}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={24} />
          </button>

        </div>

        {/* Category Form */}
        <form onSubmit={handleSubmit}>

          <div className="space-y-5 p-6">

            {/* Category Name */}
            <label className="block">

              <span className={labelStyle}>
                Category Name *
              </span>

              <input
                type="text"
                required
                maxLength={100}
                disabled={loading || hasProducts}
                value={formData.name}
                onChange={(e) =>
                  handleChange("name", e.target.value)
                }
                placeholder="Example: Electronics"
                className={inputStyle}
              />

            </label>

            {/* Linked Product Warning */}
            {hasProducts && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                <Lock
                  size={20}
                  className="mt-0.5 shrink-0 text-amber-600"
                />

                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    Category name is locked
                  </p>

                  <p className="mt-1 text-xs text-amber-700">
                    This category contains{" "}
                    {category?.productCount} linked
                    products. Its name cannot be changed.
                    You can still edit the description.
                  </p>
                </div>

              </div>
            )}

            {/* Slug Preview */}
            <div>

              <label className={labelStyle}>
                Category Slug
              </label>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {slug || "auto-generated-slug"}
              </div>

              <p className="mt-2 text-xs text-slate-400">
                Automatically generated from category name
              </p>

            </div>

            {/* Description */}
            <label className="block">

              <span className={labelStyle}>
                Description
              </span>

              <textarea
                rows={4}
                maxLength={1000}
                disabled={loading}
                value={formData.description}
                onChange={(e) =>
                  handleChange(
                    "description",
                    e.target.value
                  )
                }
                placeholder="Enter category description"
                className={`${inputStyle} resize-none`}
              />

              <span className="mt-1 block text-right text-xs text-slate-400">
                {formData.description.length}/1000
              </span>

            </label>

            {/* Image URL */}
            <label className="block">

              <span className={labelStyle}>
                Image URL (Optional)
              </span>

              <input
                type="url"
                disabled={loading}
                value={formData.image}
                onChange={(e) =>
                  handleChange("image", e.target.value)
                }
                placeholder="https://example.com/image.jpg"
                className={inputStyle}
              />

            </label>

          </div>

          {/* Modal Footer */}
          <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 p-6">

            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >

              {loading ? (
                <Loader2
                  size={19}
                  className="animate-spin"
                />
              ) : (
                <Save size={19} />
              )}

              {loading
                ? "Saving..."
                : isEditing
                ? "Update Category"
                : "Save Category"}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}