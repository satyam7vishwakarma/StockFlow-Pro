import type { Product } from "./product";

export type MovementType =
  | "STOCK_IN"
  | "STOCK_OUT"
  | "ADJUSTMENT";

export type MovementReason =
  | "PURCHASE"
  | "SALE"
  | "CUSTOMER_RETURN"
  | "SUPPLIER_RETURN"
  | "DAMAGED"
  | "EXPIRED"
  | "LOST"
  | "STOCK_CORRECTION"
  | "OPENING_STOCK"
  | "OTHER";

export type InventoryStatus =
  | "all"
  | "in-stock"
  | "low-stock"
  | "out-of-stock";

export interface MovementUser {
  _id: string;
  name: string;
  role: "admin" | "staff";
}

export interface MovementSupplier {
  _id: string;
  name: string;
  supplierCode: string;
}

export interface StockMovement {
  _id: string;
  product: string;
  productName: string;
  sku: string;
  movementType: MovementType;
  reason: MovementReason;
  quantity: number;
  previousStock: number;
  newStock: number;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;

  supplier: MovementSupplier | string | null;

  referenceNumber: string;
  notes: string;

  performedBy: MovementUser | string | null;

  stockChange: number;
  movementValue: number;
  direction: "IN" | "OUT" | "NONE";

  createdAt: string;
}

export interface StockMovementFormData {
  productId: string;
  movementType: MovementType;
  reason: MovementReason;
  quantity?: number;
  adjustedStock?: number;
  supplierId?: string;
  referenceNumber?: string;
  notes?: string;
}

export interface InventoryStats {
  totalProducts: number;
  totalStock: number;
  inventoryValue: number;
  potentialSalesValue: number;
  potentialProfit: number;
  lowStock: number;
  outOfStock: number;
  inStock: number;
  stockIn: number;
  stockOut: number;
  adjustments: number;
  totalMovements: number;
}

export interface InventoryPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface InventoryFilters {
  search?: string;
  category?: string;
  status?: InventoryStatus;
  page?: number;
  limit?: number;
}

export interface MovementFilters {
  search?: string;
  productId?: string;
  movementType?: MovementType;
  reason?: MovementReason;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface InventoryProductsResponse {
  success: boolean;
  products: Product[];
  pagination: InventoryPagination;
}

export interface StockMovementsResponse {
  success: boolean;
  movements: StockMovement[];
  pagination: InventoryPagination;
}

export interface StockMovementResponse {
  success: boolean;
  message?: string;
  movement: StockMovement;
}

export interface CreateStockMovementResponse {
  success: boolean;
  message: string;
  product: Product;
  movement: StockMovement;
}

export interface LowStockResponse {
  success: boolean;
  total: number;
  products: Product[];
}

export interface InventoryStatsResponse {
  success: boolean;
  stats: InventoryStats;
}