import api from "./api";

import type {
  InventoryFilters,
  MovementFilters,
  StockMovementFormData,
  InventoryProductsResponse,
  StockMovementsResponse,
  StockMovementResponse,
  CreateStockMovementResponse,
  LowStockResponse,
  InventoryStatsResponse,
} from "../types/inventory";

// Get Inventory Products
export const getInventoryProducts = async (
  filters: InventoryFilters = {}
): Promise<InventoryProductsResponse> => {
  const response = await api.get(
    "/inventory/products",
    { params: filters }
  );

  return response.data;
};

// Get Inventory Statistics
export const getInventoryStats =
  async (): Promise<InventoryStatsResponse> => {
    const response = await api.get(
      "/inventory/stats"
    );

    return response.data;
  };

// Get Low Stock Products
export const getLowStockProducts =
  async (): Promise<LowStockResponse> => {
    const response = await api.get(
      "/inventory/low-stock"
    );

    return response.data;
  };

// Get Stock Movement History
export const getStockMovements = async (
  filters: MovementFilters = {}
): Promise<StockMovementsResponse> => {
  const response = await api.get(
    "/inventory/movements",
    { params: filters }
  );

  return response.data;
};

// Get Single Stock Movement
export const getStockMovementById = async (
  id: string
): Promise<StockMovementResponse> => {
  const response = await api.get(
    `/inventory/movements/${id}`
  );

  return response.data;
};

// Create Stock Movement
export const createStockMovement = async (
  data: StockMovementFormData
): Promise<CreateStockMovementResponse> => {
  const response = await api.post(
    "/inventory/movements",
    data
  );

  return response.data;
};