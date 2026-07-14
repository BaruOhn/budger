// src/features/transactions/types.ts

import type {
  CategoryIconId,
} from "@/features/categories/category-icon-preset";

export type TransactionType =
  | "income"
  | "expense";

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
  date: string;
  tagIds: string[];
}

export interface TransactionGroup {
  id: string;
  dateLabel: string;
  items: TransactionItem[];
}

export interface TransactionSummaryData {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  periodLabel: string;
}

export interface TransactionSelectOption {
  value: string;
  label: string;
}

export interface TransactionCategoryOption {
  value: string;
  label: string;
  type: TransactionType;
  icon: CategoryIconId;
  color: string;
}

export interface TransactionTagOption {
  id: string;
  label: string;
}

export interface AddTransactionFormOptions {
  categories: TransactionCategoryOption[];
  repeats: TransactionSelectOption[];
  tags: TransactionTagOption[];
}

export interface TransactionsPageData {
  summary: TransactionSummaryData;
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
  categoryExpensesThisMonth: MonthlyCategoryExpensesData;
}

export interface MonthlyCategoryExpenseItem {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: CategoryIconId;
  amount: number;
}

export interface MonthlyCategoryExpensesData {
  periodLabel: string;
  total: number;
  items: MonthlyCategoryExpenseItem[];
}