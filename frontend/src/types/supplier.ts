/* =========================================
   PAYMENT TERMS
========================================= */

export type PaymentTerms =
  | "Immediate"
  | "7 Days"
  | "15 Days"
  | "30 Days"
  | "45 Days"
  | "60 Days";

/* =========================================
   SUPPLIER ADDRESS
========================================= */

export interface SupplierAddress {
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

/* =========================================
   SUPPLIER MODEL
========================================= */

export interface Supplier {
  _id: string;
  name: string;
  supplierCode: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  alternatePhone: string;
  email: string;
  gstin: string;
  panNumber: string;
  address: SupplierAddress;
  fullAddress: string;
  paymentTerms: PaymentTerms;
  creditLimit: number;
  notes: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/* =========================================
   SUPPLIER FORM DATA
========================================= */

export interface SupplierFormData {
  name: string;
  supplierCode: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  alternatePhone: string;
  email: string;
  gstin: string;
  panNumber: string;
  address: SupplierAddress;
  paymentTerms: PaymentTerms;
  creditLimit: number;
  notes: string;
  isActive: boolean;
}

/* =========================================
   SUPPLIER DROPDOWN
========================================= */

export interface ActiveSupplier {
  _id: string;
  name: string;
  supplierCode: string;
  companyName: string;
}

/* =========================================
   SUPPLIER STATISTICS
========================================= */

export interface SupplierStats {
  totalSuppliers: number;
  activeSuppliers: number;
  inactiveSuppliers: number;
  totalCreditLimit: number;
}

/* =========================================
   PAGINATION
========================================= */

export interface SupplierPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* =========================================
   SUPPLIER FILTERS
========================================= */

export interface SupplierFilters {
  search?: string;
  status?: "all" | "active" | "inactive";
  page?: number;
  limit?: number;
}

/* =========================================
   API RESPONSE TYPES
========================================= */

export interface SuppliersResponse {
  success: boolean;
  suppliers: Supplier[];
  pagination: SupplierPagination;
}

export interface SupplierResponse {
  success: boolean;
  message?: string;
  supplier: Supplier;
}

export interface ActiveSuppliersResponse {
  success: boolean;
  total: number;
  suppliers: ActiveSupplier[];
}

export interface SupplierStatsResponse {
  success: boolean;
  stats: SupplierStats;
}

export interface SupplierActionResponse {
  success: boolean;
  message: string;
  supplier: Supplier;
}