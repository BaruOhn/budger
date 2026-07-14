// src/features/recurring/types.ts

import type {
  CategoryIconId,
} from "@/features/categories/category-icon-preset";

export type RecurrenceFrequency =
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly";

export type RecurringTransactionType =
  | "income"
  | "expense";

export interface RecurringTransaction {
  id: string;
  label: string;
  amount: number;
  type: RecurringTransactionType;
  frequency: RecurrenceFrequency;

  categoryId: string;
  categoryName: string;
  categoryIcon: CategoryIconId;
  categoryColor: string;

  nextDate: string;
}

export interface CategorySelectOption {
  id: string;
  name: string;
  type: RecurringTransactionType;
  icon: CategoryIconId;
  color: string;
}

export interface RecurringPageData {
  items: RecurringTransaction[];
  categories: CategorySelectOption[];
}