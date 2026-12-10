/* =========================================
   PRODUCT TYPE
========================================= */

export interface Product {
  _id: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  description: string;

  /* Admin-only financial fields */

  purchasePrice?: number;
  profit?: number;

  /* Public product information */

  sellingPrice: number;
  stock: number;
  minStock: number;
  unit: string;
  gstRate: number;
  hsnCode: string;
  supplier: string;
  image: string;

  isActive: boolean;
  isLowStock: boolean;

  stockStatus:
    | "In Stock"
    | "Low Stock"
    | "Out of Stock";

  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/* =========================================
   PRODUCT FORM DATA
========================================= */

export interface ProductFormData {
  name: string;
  sku: string;
  barcode: string;
  category: string;
  description: string;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  unit: string;
  gstRate: number;
  hsnCode: string;
  supplier: string;
  image: string;
}

/* =========================================
   PRODUCT STATISTICS
========================================= */

export interface ProductStats {
  totalProducts: number;
  totalStock: number;
  lowStock: number;
  outOfStock: number;

  /* Admin-only financial statistics */

  inventoryValue?: number;
}

/* =========================================
   PAGINATION
========================================= */

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* =========================================
   PRODUCT FILTERS
========================================= */

export interface ProductFilters {
  search?: string;
  category?: string;
  status?: string;
  page?: number;
  limit?: number;
}

/* =========================================
   GET PRODUCTS RESPONSE
========================================= */

export interface ProductsResponse {
  success: boolean;
  products: Product[];
  pagination: Pagination;
}

/* =========================================
   SINGLE PRODUCT RESPONSE
========================================= */

export interface ProductResponse {
  success: boolean;
  message?: string;
  product: Product;
}

/* =========================================
   PRODUCT STATISTICS RESPONSE
========================================= */

export interface ProductStatsResponse {
  success: boolean;
  stats: ProductStats;
}

/* =========================================
   DELETE PRODUCT RESPONSE
========================================= */

export interface DeleteProductResponse {
  success: boolean;
  message: string;
}