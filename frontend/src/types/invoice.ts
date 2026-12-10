export type PaymentMethod =
  | "CASH"
  | "UPI"
  | "CARD"
  | "BANK_TRANSFER"
  | "CREDIT";

export type CollectionMethod = Exclude<
  PaymentMethod,
  "CREDIT"
>;

export type PaymentStatus =
  | "PAID"
  | "PARTIAL"
  | "UNPAID";

export type InvoiceStatus =
  | "COMPLETED"
  | "CANCELLED";

export type TaxType =
  | "INTRA_STATE"
  | "INTER_STATE";

export interface InvoiceUser {
  _id: string;
  name: string;
  role: string;
}

export interface InvoiceItem {
  product: string;
  productName: string;
  sku: string;
  hsnCode: string;
  unit: string;
  quantity: number;
  purchasePrice?: number;
  sellingPrice: number;
  gstRate: number;
  discount: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  gstAmount: number;
  total: number;
}

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;

  customer: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerGSTIN: string;

  billingAddress: string;
  shippingAddress: string;

  sellerName: string;
  sellerGSTIN: string;
  sellerAddress: string;
  sellerState: string;

  placeOfSupply: string;
  taxType: TaxType;

  items: InvoiceItem[];

  subtotal: number;
  discountAmount: number;
  taxableAmount: number;

  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalGST: number;

  grandTotal: number;
  totalCost?: number;
  totalProfit?: number;

  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;

  paidAmount: number;
  dueAmount: number;
  paymentReference: string;

  status: InvoiceStatus;

  cancellationReason: string;
  cancelledAt: string | null;
  cancelledBy: string | InvoiceUser | null;

  notes: string;

  createdBy: string | InvoiceUser;

  totalItems: number;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceFormItem {
  productId: string;
  quantity: number;
  discount: number;
}

export interface InvoiceFormData {
  customerId?: string;
  items: InvoiceFormItem[];
  paymentMethod: PaymentMethod;
  paidAmount?: number;
  paymentReference: string;
  placeOfSupply: string;
  notes: string;
}

export interface BusinessInfo {
  name: string;
  gstin: string;
  address: string;
  state: string;
}

export interface InvoiceStats {
  totalInvoices: number;
  totalSales: number;
  totalGST: number;
  totalProfit: number;
  totalDiscount: number;
  totalPaid: number;
  totalDue: number;
  paidInvoices: number;
  unpaidInvoices: number;
}

export interface InvoiceFilters {
  search?: string;
  status?: string;
  paymentStatus?: string;
  customerId?: string;
  page?: number;
  limit?: number;
}

export interface InvoicePagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface InvoiceResponse {
  success: boolean;
  message?: string;
  invoice: Invoice;
}

export interface InvoicesResponse {
  success: boolean;
  invoices: Invoice[];
  pagination: InvoicePagination;
}

export interface InvoiceStatsResponse {
  success: boolean;
  stats: InvoiceStats;
}

export interface BusinessInfoResponse {
  success: boolean;
  business: BusinessInfo;
}

/* =========================================
   PAYMENT COLLECTION TYPES
========================================= */

export interface Payment {
  _id: string;

  invoice: string;
  invoiceNumber: string;
  customer: string;

  amount: number;
  paymentMethod: CollectionMethod;
  paymentReference: string;
  requestId: string;

  previousDue: number;
  remainingDue: number;

  notes: string;

  receivedBy: string | InvoiceUser;

  createdAt: string;
}

export interface PaymentFormData {
  amount: number;
  paymentMethod: CollectionMethod;
  paymentReference: string;
  requestId: string;
  notes: string;
}

export interface PaymentResponse {
  success: boolean;
  message: string;
  invoice: Invoice;
  payment: Payment;
}

export interface PaymentHistoryInvoice {
  _id: string;
  invoiceNumber: string;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: PaymentStatus;
  status: InvoiceStatus;
}

export interface PaymentHistoryResponse {
  success: boolean;
  invoice: PaymentHistoryInvoice;
  payments: Payment[];
  pagination: InvoicePagination;
}

export interface CancelInvoiceData {
  reason: string;
}