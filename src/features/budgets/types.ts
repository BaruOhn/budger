import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import type { CategoryOption } from "@/features/categories/types";
import type { DateOnlyString } from "@/lib/date-only";
import type { MonthKey } from "@/lib/month-period";

import type { BudgetCarryOverItem } from "./budget-carry-over";
import type { BudgetPace } from "./budget-pace";

export interface BudgetItem {
  id: string;
  name: string;
  color: string;

  // Rozpočet, který má přihlášený uživatel připnutý na Přehledu.
  pinned: boolean;
  spentAmount: number;
  totalAmount: number;

  // Tempo čerpání pro větu „ještě X Kč na den“ na kartě.
  pace: BudgetPace;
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
  icon: CategoryIconId;
  color: string;
}

export interface BudgetsPageData {
  budgets: BudgetItem[];
  categories: CategoryOption[];

  // Rozpočty minulého měsíce, které jde převést.
  carryOver: { monthLabel: string; items: BudgetCarryOverItem[] };
}

export interface BudgetDetailData {
  id: string;
  name: string;
  pinned: boolean;
  monthKey: MonthKey;

  // Měsíc rozpočtu, např. „prosinec 2026“.
  monthLabel: string;
  total: number;
  spent: number;

  // Prázdné pole má celkový rozpočet, který sleduje všechny výdaje.
  categories: BudgetCategoryDetail[];
  transactions: BudgetTransactionDetail[];

  // Transakce, které by rozpočet sledoval, ale uživatel je vyřadil.
  excludedTransactions: BudgetTransactionDetail[];
  pace: BudgetPace;

  // Podklady pro úpravu rozpočtu přímo v detailu.
  editData: BudgetEditData;
  categoryOptions: CategoryOption[];
}

export interface BudgetEditData {
  id: string;
  name: string;
  color: string;
  totalAmount: number;
  categoryLimits: Record<string, number>;
}
