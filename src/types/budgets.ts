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
  icon: "food" | "housing" | "transport" | "shopping" | "activity" | "other";
  suggestedAmount?: number;
}

export interface BudgetsPageData {
  budgets: BudgetItem[];
  categories: BudgetCategoryOption[];
}