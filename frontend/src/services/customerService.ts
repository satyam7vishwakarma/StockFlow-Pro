import api from "./api";

import type {
  CustomerFormData,
  CustomerFilters,
  CustomersResponse,
  CustomerResponse,
  ActiveCustomersResponse,
  CustomerStatsResponse,
  CustomerActionResponse,
} from "../types/customer";

/* =========================================
   GET ALL CUSTOMERS
========================================= */

export const getCustomers = async (
  filters: CustomerFilters = {}
): Promise<CustomersResponse> => {
  const response = await api.get<CustomersResponse>(
    "/customers",
    {
      params: filters,
    }
  );

  return response.data;
};

/* =========================================
   GET SINGLE CUSTOMER
========================================= */

export const getCustomerById = async (
  id: string
): Promise<CustomerResponse> => {
  const response = await api.get<CustomerResponse>(
    `/customers/${id}`
  );

  return response.data;
};

/* =========================================
   CREATE CUSTOMER
========================================= */

export const createCustomer = async (
  data: CustomerFormData
): Promise<CustomerResponse> => {
  const response = await api.post<CustomerResponse>(
    "/customers",
    data
  );

  return response.data;
};

/* =========================================
   UPDATE CUSTOMER
========================================= */

export const updateCustomer = async (
  id: string,
  data: Partial<CustomerFormData>
): Promise<CustomerResponse> => {
  const response = await api.put<CustomerResponse>(
    `/customers/${id}`,
    data
  );

  return response.data;
};

/* =========================================
   DEACTIVATE CUSTOMER
========================================= */

export const deleteCustomer = async (
  id: string
): Promise<CustomerActionResponse> => {
  const response =
    await api.delete<CustomerActionResponse>(
      `/customers/${id}`
    );

  return response.data;
};

/* =========================================
   RESTORE CUSTOMER
========================================= */

export const restoreCustomer = async (
  id: string
): Promise<CustomerActionResponse> => {
  const response =
    await api.patch<CustomerActionResponse>(
      `/customers/${id}/restore`
    );

  return response.data;
};

/* =========================================
   GET ACTIVE CUSTOMERS
========================================= */

export const getActiveCustomers =
  async (): Promise<ActiveCustomersResponse> => {
    const response =
      await api.get<ActiveCustomersResponse>(
        "/customers/active"
      );

    return response.data;
  };

/* =========================================
   GET CUSTOMER STATISTICS
========================================= */

export const getCustomerStats =
  async (): Promise<CustomerStatsResponse> => {
    const response =
      await api.get<CustomerStatsResponse>(
        "/customers/stats"
      );

    return response.data;
  };