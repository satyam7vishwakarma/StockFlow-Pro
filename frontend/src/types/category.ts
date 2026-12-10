export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  productCount?: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryFormData {
  name: string;
  description: string;
  image: string;
}

export interface CategoryStats {
  totalCategories: number;
  categoriesWithProducts: number;
  emptyCategories: number;
}

export interface CategoryFilters {
  search?: string;
}

export interface CategoriesResponse {
  success: boolean;
  total: number;
  categories: Category[];
}

export interface CategoryResponse {
  success: boolean;
  message?: string;
  category: Category;
}

export interface CategoryStatsResponse {
  success: boolean;
  stats: CategoryStats;
}

export interface DeleteCategoryResponse {
  success: boolean;
  message: string;
}