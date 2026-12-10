import api from "./api";

import type {
  InvoiceFormData,
  InvoiceFilters,
  InvoiceResponse,
  InvoicesResponse,
  InvoiceStatsResponse,
  BusinessInfoResponse,
  PaymentFormData,
  PaymentResponse,
  PaymentHistoryResponse,
  CancelInvoiceData,
} from "../types/invoice";

/* CREATE INVOICE */

export const createInvoice = async (
  data: InvoiceFormData
): Promise<InvoiceResponse> => {
  const response = await api.post(
    "/invoices",
    data
  );

  return response.data;
};

/* GET ALL INVOICES */

export const getInvoices = async (
  filters: InvoiceFilters = {}
): Promise<InvoicesResponse> => {
  const response = await api.get(
    "/invoices",
    {
      params: filters,
    }
  );

  return response.data;
};

/* GET SINGLE INVOICE */

export const getInvoiceById = async (
  id: string
): Promise<InvoiceResponse> => {
  const response = await api.get(
    `/invoices/${id}`
  );

  return response.data;
};

/* BILLING STATISTICS */

export const getInvoiceStats =
  async (): Promise<InvoiceStatsResponse> => {
    const response = await api.get(
      "/invoices/stats"
    );

    return response.data;
  };

/* BUSINESS INFORMATION */

export const getBusinessInfo =
  async (): Promise<BusinessInfoResponse> => {
    const response = await api.get(
      "/invoices/business"
    );

    return response.data;
  };

/* CANCEL INVOICE */

export const cancelInvoice = async (
  id: string,
  data: CancelInvoiceData
): Promise<InvoiceResponse> => {
  const response = await api.patch(
    `/invoices/${id}/cancel`,
    data
  );

  return response.data;
};

/* COLLECT PAYMENT */

export const collectPayment = async (
  id: string,
  data: PaymentFormData
): Promise<PaymentResponse> => {
  const response = await api.post(
    `/invoices/${id}/payments`,
    data
  );

  return response.data;
};

/* PAYMENT HISTORY */

export const getPaymentHistory = async (
  id: string,
  page = 1,
  limit = 20
): Promise<PaymentHistoryResponse> => {
  const response = await api.get(
    `/invoices/${id}/payments`,
    {
      params: {
        page,
        limit,
      },
    }
  );

  return response.data;
};