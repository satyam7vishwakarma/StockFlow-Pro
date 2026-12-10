import api from "./api";

import type {
  ReportFilters,
  SalesReportResponse,
} from "../types/report";

export const getSalesReport = async (
  filters: ReportFilters = {
    period: "monthly",
  }
): Promise<SalesReportResponse> => {
  const response =
    await api.get<SalesReportResponse>(
      "/reports/sales",
      {
        params: filters,
      }
    );

  return response.data;
};