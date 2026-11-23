import type { CategoryIconId } from "./category-icon-preset";

import type { TransactionType } from "@/lib/transaction-type";

// Typ je společný pro celou aplikaci, tady se jen znovu exportuje.
export type { TransactionType };

export type DeleteCategoryResult =
  | { mode: "deleted"; usage: CategoryUsageSummary }
  | { mode: "archived"; usage: CategoryUsageSummary };

export interface CategoryUsageSummary {
  transactions: number;
  recurringTransactions: number;
  activeRecurringTransactions: number;
  budgetLimits: number;
  total: number;
}

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconId;
  type: TransactionType;
  color: string;

  archived: boolean;
  usage: CategoryUsageSummary;
}

export interface CategoriesPageData {
  income: Category[];
  expense: Category[];

  archivedIncome: Category[];
  archivedExpense: Category[];
}

export interface CategoryPickerOption {
  value: string;
  label: string;
  icon: CategoryIconId;
  color: string;

  archived?: boolean;
  disabled?: boolean;
  description?: string;
}
