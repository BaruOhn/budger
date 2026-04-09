export interface BudgetCategoryDetail {
  id: string;
  name: string;
  spent: number;
  total: number;
  status: "safe" | "danger" | "neutral";
  icon: "food" | "housing" | "transport" | "activity" | "other";
}

export interface BudgetHistoryItem {
  id: string;
  label: string;
  spent: number;
  total: number;
}

export interface BudgetDetailData {
  total: number;
  spent: number;
  showCategories: boolean;
  categories?: BudgetCategoryDetail[];
  history: BudgetHistoryItem[];
}