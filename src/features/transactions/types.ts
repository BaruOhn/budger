import type { RecordAuthor } from "@/lib/record-author";
import type { DateOnlyString } from "@/lib/date-only";

import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { CategoryPickerOption } from "@/features/categories/types";

import type { MonthKey } from "@/lib/history/period";

import type {
  SavingsMovementType,
  TransactionType,
} from "@/lib/transaction-type";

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

interface TransactionItemBase {
  id: string;
  title: string;

  // Se znaménkem: kladná přidává volné peníze, záporná je ubírá.
  amount: number;
  rawAmount: number;

  // Název kategorie, u spoření popis pohybu („Vklad do spoření“).
  category: string;
  categoryColor: string;
  icon: CategoryIconId;

  note: string;
  date: DateOnlyString;
  tagIds: string[];

  // Štítky k zobrazení v řádku (i archivované – jsou na transakci dál).
  tags: { id: string; label: string; color: string }[];

  excludedBudgetIds: string[];

  // Kdo záznam přidal – jen ve sdílené peněžence (NEW-8 S4).
  author: RecordAuthor | null;
}

// Příjem nebo výdaj s kategorií.
export interface CategorizedTransactionItem extends TransactionItemBase {
  type: TransactionType;
  categoryId: string;
  savingsGoalName: null;
}

// Vklad do cíle spoření nebo výběr z něj – bez kategorie, upravuje se v okně pohybu spoření (i z Transakcí).
export interface SavingsMovementItem extends TransactionItemBase {
  type: SavingsMovementType;
  categoryId: null;
  savingsGoalName: string;

  // Cíl pohybu – graf a filtr Spoření podle cílů (15. 12. 2026).
  savingsGoalId: string;
  savingsGoalColor: string;

  // Pohyb smazaného cíle (SAV-3) zůstává jen v historii – nejde upravit.
  savingsGoalDeleted: boolean;
}

export type TransactionItem = CategorizedTransactionItem | SavingsMovementItem;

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
