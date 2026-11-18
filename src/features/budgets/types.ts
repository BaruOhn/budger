import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { DateOnlyString } from "@/lib/dateOnly";

import type { MonthKey } from "@/lib/history/period";

export interface BudgetItem {
  id: string;
  name: string;
  spentAmount: number;
  totalAmount: number;
  note: string;
  editData: BudgetEditData;
}

export interface BudgetCategoryOption {
  id: string;
  name: string;
  icon: CategoryIconId;
  color: string;
  archived: boolean;
  suggestedAmount?: number;
}

export interface BudgetCategoryDetail {
  id: string;
  name: string;
  spent: number;
  total: number;
  status: "safe" | "danger" | "neutral";
  icon: CategoryIconId;
  color: string;
}

export interface BudgetTransactionDetail {
  id: string;
  title: string;
  amount: number;
  date: DateOnlyString;

  categoryName: string;
  categoryIcon: CategoryIconId;
  categoryColor: string;
}

interface BudgetHistoryItem {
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
  name: string;
  monthKey: MonthKey;

  total: number;
  spent: number;

  showCategories: boolean;
  categories?: BudgetCategoryDetail[];

  transactions: BudgetTransactionDetail[];

  // Transakce, které by rozpočet sledoval, ale uživatel je vyřadil.
  excludedTransactions: BudgetTransactionDetail[];

  history: BudgetHistoryItem[];
}

export interface BudgetEditData {
  id: string;
  name: string;
  totalAmount: number;
  categoryLimits: Record<string, number>;
}
