export type CustomerType =
  | "Individual"
  | "Business";

export type PaymentTerms =
  | "Immediate"
  | "7 Days"
  | "15 Days"
  | "30 Days"
  | "45 Days"
  | "60 Days";

/* =========================================
   CUSTOMER ADDRESS
========================================= */

export interface CustomerAddress {
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

/* =========================================
   CUSTOMER
========================================= */

export interface Customer {
  _id: string;
  name: string;
  customerCode: string;
  customerType: CustomerType;
  companyName: string;
  contactPerson: string;
  phone: string;
  alternatePhone: string;
  email: string;
  gstin: string;
  panNumber: string;

  billingAddress: CustomerAddress;
  shippingAddress: CustomerAddress;
  sameAsBilling: boolean;

  /* Admin-only financial fields */

  paymentTerms?: PaymentTerms;
  creditLimit?: number;
  totalPurchases?: number;
  outstandingBalance?: number;
  availableCredit?: number;

  /* Purchase information */

  totalOrders: number;
  lastPurchaseDate: string | null;

  notes: string;
  isActive: boolean;

  fullBillingAddress: string;
  fullShippingAddress: string;

  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/* =========================================
   CUSTOMER FORM DATA
========================================= */

export interface CustomerFormData {
  name: string;
  customerCode: string;
  customerType: CustomerType;
  companyName: string;
  contactPerson: string;
  phone: string;
  alternatePhone: string;
  email: string;
  gstin: string;
  panNumber: string;

  billingAddress: CustomerAddress;
  shippingAddress: CustomerAddress;
  sameAsBilling: boolean;

  paymentTerms?: PaymentTerms;
  creditLimit?: number;

  notes: string;
}

/* =========================================
   ACTIVE CUSTOMER
========================================= */

export interface ActiveCustomer {
  _id: string;
  name: string;
  customerCode: string;
  customerType: CustomerType;
  companyName: string;
  phone: string;
}

/* =========================================
   CUSTOMER STATISTICS
========================================= */

export interface CustomerStats {
  totalCustomers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  individualCustomers: number;
  businessCustomers: number;

  totalCreditLimit: number;
  totalOutstanding: number;
  totalPurchases: number;
  totalOrders: number;
}

/* =========================================
   PAGINATION
========================================= */

export interface CustomerPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* =========================================
   CUSTOMER FILTERS
========================================= */

export interface CustomerFilters {
  search?: string;
  status?: string;
  customerType?: string;
  page?: number;
  limit?: number;
}

/* =========================================
   CUSTOMER RESPONSES
========================================= */

export interface CustomersResponse {
  success: boolean;
  customers: Customer[];
  pagination: CustomerPagination;
}

export interface CustomerResponse {
  success: boolean;
  message?: string;
  customer: Customer;
}

export interface ActiveCustomersResponse {
  success: boolean;
  total: number;
  customers: ActiveCustomer[];
}

export interface CustomerStatsResponse {
  success: boolean;
  stats: CustomerStats;
}

export interface CustomerActionResponse {
  success: boolean;
  message: string;
  customer?: Customer;
}