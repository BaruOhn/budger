import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { DateOnlyString } from "@/lib/date-only";

import type { MonthKey } from "@/lib/history/period";

import type { BudgetCarryOverItem } from "./budget-carry-over";
import type { BudgetPace } from "./budget-pace";

export interface BudgetItem {
  id: string;
  name: string;

  // Připnutý na Přehled (rozhodnutí 20).
  pinned: boolean;
  spentAmount: number;
  totalAmount: number;

  // Tempo čerpání (věta „ještě X Kč na den“ na dlaždici).
  pace: BudgetPace;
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
  id: string;
  name: string;

  // Připnutý na Přehled (rozhodnutí 20).
  pinned: boolean;
  monthKey: MonthKey;

  // Měsíc rozpočtu, např. „prosinec 2026“.
  monthLabel: string;

  total: number;
  spent: number;

  showCategories: boolean;
  categories?: BudgetCategoryDetail[];

  transactions: BudgetTransactionDetail[];

  // Transakce, které by rozpočet sledoval, ale uživatel je vyřadil.
  excludedTransactions: BudgetTransactionDetail[];

  // Čerpání po dnech oproti rovnoměrnému tempu (graf v detailu).
  pace: BudgetPace;

  // Úprava rozpočtu přímo v detailu.
  editData: BudgetEditData;
  categoryOptions: BudgetCategoryOption[];
}

export interface BudgetEditData {
  id: string;
  name: string;

  // Barva lišty čerpání z palety (přání uživatelky 9. 12. 2026).
  color: string;
  totalAmount: number;
  categoryLimits: Record<string, number>;
}
