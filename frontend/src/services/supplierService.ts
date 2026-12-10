import api from "./api";

import type {
  SupplierFormData,
  SupplierFilters,
  SuppliersResponse,
  SupplierResponse,
  ActiveSuppliersResponse,
  SupplierStatsResponse,
  SupplierActionResponse,
} from "../types/supplier";

/* =========================================
   GET ALL SUPPLIERS
========================================= */

export const getSuppliers = async (
  filters: SupplierFilters = {}
): Promise<SuppliersResponse> => {
  const response = await api.get<SuppliersResponse>(
    "/suppliers",
    {
      params: filters,
    }
  );

  return response.data;
};

/* =========================================
   GET SINGLE SUPPLIER
========================================= */

export const getSupplierById = async (
  id: string
): Promise<SupplierResponse> => {
  const response = await api.get<SupplierResponse>(
    `/suppliers/${id}`
  );

  return response.data;
};

/* =========================================
   CREATE SUPPLIER
========================================= */

export const createSupplier = async (
  data: SupplierFormData
): Promise<SupplierResponse> => {
  const response = await api.post<SupplierResponse>(
    "/suppliers",
    data
  );

  return response.data;
};

/* =========================================
   UPDATE SUPPLIER
========================================= */

export const updateSupplier = async (
  id: string,
  data: Partial<SupplierFormData>
): Promise<SupplierResponse> => {
  const response = await api.put<SupplierResponse>(
    `/suppliers/${id}`,
    data
  );

  return response.data;
};

/* =========================================
   DEACTIVATE SUPPLIER
========================================= */

export const deleteSupplier = async (
  id: string
): Promise<SupplierActionResponse> => {
  const response =
    await api.delete<SupplierActionResponse>(
      `/suppliers/${id}`
    );

  return response.data;
};

/* =========================================
   RESTORE SUPPLIER
========================================= */

export const restoreSupplier = async (
  id: string
): Promise<SupplierActionResponse> => {
  const response =
    await api.patch<SupplierActionResponse>(
      `/suppliers/${id}/restore`
    );

  return response.data;
};

/* =========================================
   GET ACTIVE SUPPLIERS
========================================= */

export const getActiveSuppliers =
  async (): Promise<ActiveSuppliersResponse> => {
    const response =
      await api.get<ActiveSuppliersResponse>(
        "/suppliers/active"
      );

    return response.data;
  };

/* =========================================
   GET SUPPLIER STATISTICS
========================================= */

export const getSupplierStats =
  async (): Promise<SupplierStatsResponse> => {
    const response =
      await api.get<SupplierStatsResponse>(
        "/suppliers/stats"
      );

    return response.data;
  };