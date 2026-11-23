import type { DateOnlyString } from "@/lib/dateOnly";

import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { CategoryPickerOption } from "@/features/categories/types";

import type { MonthKey } from "@/lib/history/period";

import type { TransactionType } from "@/lib/transaction-type";

// Typ je společný pro celou aplikaci, tady se jen znovu exportuje.
export type { TransactionType };

export interface SaveTransactionInput {
  amount: number;
  type: TransactionType;
  categoryId: string;
  date: DateOnlyString;
  note?: string;
  tagIds?: string[];
  excludedBudgetIds?: string[];
}

export interface TransactionItem {
  id: string;
  title: string;
  amount: number;
  rawAmount: number;
  type: TransactionType;

  category: string;
  categoryId: string;
  categoryColor: string;
  icon: CategoryIconId;

  note: string;
  date: DateOnlyString;
  tagIds: string[];

  excludedBudgetIds: string[];
}

export interface TransactionGroup {
  id: string;
  dateLabel: string;
  items: TransactionItem[];
}

export interface TransactionCategoryOption extends CategoryPickerOption {
  type: TransactionType;
}

export interface TransactionTagOption {
  id: string;
  label: string;
  color: string;
  archived: boolean;
}

interface TransactionBudgetOption {
  id: string;
  label: string;
  month: MonthKey;
  categoryIds: string[];
}

export interface AddTransactionFormOptions {
  categories: TransactionCategoryOption[];
  tags: TransactionTagOption[];
  budgets: TransactionBudgetOption[];
}

export interface TransactionsPageData {
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
}
