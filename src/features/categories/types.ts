import type { TransactionType } from "@/lib/transaction-type";

import type { CategoryIconId } from "./category-icon-preset";

// Typ je společný pro celou aplikaci, modul ho jen znovu exportuje.
export type { TransactionType };

export interface CategoryInput {
  name: string;
  type: TransactionType;
  icon: CategoryIconId;
  color: string;
}

export type DeleteCategoryResult =
  | { mode: "deleted"; usage: CategoryUsageSummary }
  | { mode: "archived"; usage: CategoryUsageSummary };

export interface CategoryUsageSummary {
  transactions: number;
  recurringTransactions: number;
  // Aktivní a pozastavené pravidelné platby, podmnožina `recurringTransactions`.
  activeRecurringTransactions: number;
  budgetLimits: number;
  total: number;
}

/*
 * Volba v seznamu kategorií. Import v něm nabízí i cíle spoření, které typ
 * ani archivaci nemají.
 */
export interface CategoryPickerOption {
  id: string;
  name: string;
  icon: CategoryIconId;
  color: string;
  archived?: boolean;
}

// Kategorie k výběru. Archivovaná zůstává u záznamů, které ji už mají.
export interface CategoryOption extends CategoryPickerOption {
  type: TransactionType;
  archived: boolean;
}

// Kategorie v Nastavení s počty použití.
export interface Category extends CategoryOption {
  usage: CategoryUsageSummary;
}

export interface CategoriesPageData {
  income: Category[];
  expense: Category[];
  archivedIncome: Category[];
  archivedExpense: Category[];
}
