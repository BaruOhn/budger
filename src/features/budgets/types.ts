export type BudgetIconKey = "food" | "housing" | "transport" | "shopping" | "activity" | "other";

// Upravený typ v features/budgets/types.ts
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
  icon: BudgetIconKey;
  suggestedAmount?: number;
}

export interface BudgetCategoryDetail {
  id: string;
  name: string;
  spent: number;
  total: number;
  status: "safe" | "danger" | "neutral";
  icon: BudgetIconKey;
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
  categoryLimits: Record<string, number>; // Např. { "cat-123": 5000, "cat-456": 1000 }
}