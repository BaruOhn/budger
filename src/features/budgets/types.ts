export type BudgetIconKey = "food" | "housing" | "transport" | "shopping" | "activity" | "other";

export interface BudgetItem {
  id: string;
  name: string;
  spentAmount: number;
  totalAmount: number;
  note: string;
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