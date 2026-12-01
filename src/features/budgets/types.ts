import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { DateOnlyString } from "@/lib/dateOnly";

import type { MonthKey } from "@/lib/history/period";

import type { BudgetCarryOverItem } from "./budgetCarryOver";

export interface BudgetItem {
  id: string;
  name: string;

  // Připnutý na Přehled (rozhodnutí 20).
  pinned: boolean;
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

export interface BudgetsPageData {
  budgets: BudgetItem[];
  categories: BudgetCategoryOption[];

  // Rozpočty minulého měsíce, které jde převést (NEW-5).
  carryOver: { monthLabel: string; items: BudgetCarryOverItem[] };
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
}

export interface BudgetEditData {
  id: string;
  name: string;
  totalAmount: number;
  categoryLimits: Record<string, number>;
}
