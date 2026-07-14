// src/features/categories/types.ts

import type {
  CategoryIconId,
} from "./category-icon-preset";

export type CategoryType =
  | "income"
  | "expense";

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconId;
  type: CategoryType;
  color: string;
}

export interface CategoriesPageData {
  income: Category[];
  expense: Category[];
}