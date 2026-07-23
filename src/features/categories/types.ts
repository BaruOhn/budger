import type {
  CategoryIconId,
} from "./category-icon-preset";

export type CategoryType =
  | "income"
  | "expense";

export interface CategoryUsageSummary {
  transactions: number;
  recurringTransactions: number;
  activeRecurringTransactions: number;
  budgetLimits: number;
  importRows: number;
  total: number;
}

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconId;
  type: CategoryType;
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

export type DeleteCategoryResult =
  | {
      mode: "deleted";
      usage: CategoryUsageSummary;
    }
  | {
      mode: "archived";
      usage: CategoryUsageSummary;
    };