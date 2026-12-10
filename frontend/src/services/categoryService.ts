import api from "./api";

import type {
  CategoryFormData,
  CategoryFilters,
  CategoriesResponse,
  CategoryResponse,
  CategoryStatsResponse,
  DeleteCategoryResponse,
} from "../types/category";

/* =========================================
   GET ALL CATEGORIES
========================================= */

export const getCategories = async (
  filters: CategoryFilters = {}
): Promise<CategoriesResponse> => {
  const response = await api.get("/categories", {
    params: filters,
  });

  return response.data;
};

/* =========================================
   GET SINGLE CATEGORY
========================================= */

export const getCategoryById = async (
  id: string
): Promise<CategoryResponse> => {
  const response = await api.get(
    `/categories/${id}`
  );

  return response.data;
};

/* =========================================
   CREATE CATEGORY
========================================= */

export const createCategory = async (
  data: CategoryFormData
): Promise<CategoryResponse> => {
  const response = await api.post(
    "/categories",
    data
  );

  return response.data;
};

/* =========================================
   UPDATE CATEGORY
========================================= */

export const updateCategory = async (
  id: string,
  data: Partial<CategoryFormData>
): Promise<CategoryResponse> => {
  const response = await api.put(
    `/categories/${id}`,
    data
  );

  return response.data;
};

/* =========================================
   DELETE CATEGORY
========================================= */

export const deleteCategory = async (
  id: string
): Promise<DeleteCategoryResponse> => {
  const response = await api.delete(
    `/categories/${id}`
  );

  return response.data;
};

/* =========================================
   CATEGORY STATISTICS
========================================= */

export const getCategoryStats =
  async (): Promise<CategoryStatsResponse> => {
    const response = await api.get(
      "/categories/stats"
    );

    return response.data;
  };