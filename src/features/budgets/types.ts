// src/features/budgets/types.ts

import type {
  CategoryIconId,
} from "@/features/categories/category-icon-preset";

export interface BudgetItem {
  id: string;
  name: string;
  spentAmount: number;
  totalAmount: number;
  note: string;
  editData?: BudgetEditData;
}

export interface BudgetCategoryOption {
  id: string;
  name: string;
  icon: CategoryIconId;
  color: string;
  suggestedAmount?: number;
}

export interface BudgetCategoryDetail {
  id: string;
  name: string;
  spent: number;
  total: number;
  status:
    | "safe"
    | "danger"
    | "neutral";
  icon: CategoryIconId;
  color: string;
}

export interface BudgetHistoryItem {
  id: string;
  label: string;
  spent: number;
  total: number;
}

export interface BudgetsPageData {
  budgets: BudgetItem[];
  categories: BudgetCategoryOption[];
}

export interface BudgetDetailData {
  total: number;
  spent: number;
  showCategories: boolean;
  categories?: BudgetCategoryDetail[];
  history: BudgetHistoryItem[];
}

export interface BudgetEditData {
  id: string;
  totalAmount: number;
  categoryLimits: Record<
    string,
    number
  >;
}