import api from "./api";

import type {
  ProductFormData,
  ProductFilters,
  ProductsResponse,
  ProductResponse,
  ProductStatsResponse,
  DeleteProductResponse,
} from "../types/product";

// Get all products
export const getProducts = async (
  filters: ProductFilters = {}
): Promise<ProductsResponse> => {
  const response = await api.get("/products", {
    params: filters,
  });

  return response.data;
};

// Get single product
export const getProductById = async (
  id: string
): Promise<ProductResponse> => {
  const response = await api.get(`/products/${id}`);

  return response.data;
};

// Create product
export const createProduct = async (
  data: ProductFormData
): Promise<ProductResponse> => {
  const response = await api.post("/products", data);

  return response.data;
};

// Update product
export const updateProduct = async (
  id: string,
  data: Partial<ProductFormData>
): Promise<ProductResponse> => {
  const response = await api.put(
    `/products/${id}`,
    data
  );

  return response.data;
};

// Delete product
export const deleteProduct = async (
  id: string
): Promise<DeleteProductResponse> => {
  const response = await api.delete(`/products/${id}`);

  return response.data;
};

// Get product statistics
export const getProductStats =
  async (): Promise<ProductStatsResponse> => {
    const response = await api.get("/products/stats");

    return response.data;
  };