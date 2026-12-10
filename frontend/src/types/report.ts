export type ReportPeriod =
  | "daily"
  | "monthly"
  | "yearly"
  | "custom";

export interface ReportFilters {
  period: ReportPeriod;
  startDate?: string;
  endDate?: string;
}

export interface ReportSummary {
  totalInvoices: number;
  totalSales: number;
  netSales: number;
  totalCost: number;
  totalProfit: number;
  totalDiscount: number;
  totalGST: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalPaid: number;
  totalDue: number;
  averageInvoiceValue: number;
  profitMargin: number;
}

export interface SalesTrend {
  date: string;
  sales: number;
  profit: number;
  invoices: number;
}

export interface TopProduct {
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  revenue: number;
  gst: number;
}

export interface PaymentBreakdown {
  method: string;
  invoices: number;
  amount: number;
  dueAmount: number;
}

export interface GSTBreakdown {
  gstRate: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGST: number;
}

export interface SalesReportResponse {
  success: boolean;
  period: ReportPeriod;
  startDate: string;
  endDate: string;
  summary: ReportSummary;
  salesTrend: SalesTrend[];
  topProducts: TopProduct[];
  paymentBreakdown: PaymentBreakdown[];
  gstBreakdown: GSTBreakdown[];
}