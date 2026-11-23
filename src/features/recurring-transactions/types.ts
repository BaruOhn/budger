import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { DateOnlyString } from "@/lib/dateOnly";

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

import type { TransactionType } from "@/lib/transaction-type";

// Typ je společný pro celou aplikaci, tady se jen znovu exportuje.
export type { TransactionType };

export type RecurringTransactionStatus = "ACTIVE" | "PAUSED" | "ENDED";

export interface RecurringTransaction {
  id: string;
  label: string;
  amount: number;
  type: TransactionType;
  frequency: RecurrenceFrequency;
  status: RecurringTransactionStatus;

  categoryId: string;
  categoryName: string;
  categoryIcon: CategoryIconId;
  categoryColor: string;

  /**
   * Neměnný první výskyt, podle kterého
   * se počítají měsíční a roční termíny.
   */
  anchorDate: DateOnlyString;

  /**
   * První dosud nezpracovaný výskyt.
   */
  nextDate: DateOnlyString;

  /**
   * Poslední povolený výskyt včetně.
   */
  endsAt: DateOnlyString | null;

  /**
   * Plán lze fyzicky smazat pouze tehdy,
   * pokud ještě nemá žádnou occurrence.
   *
   * Server tuto podmínku vždy znovu ověří.
   */
  canDelete: boolean;
}

export interface CategorySelectOption {
  id: string;
  name: string;
  type: TransactionType;
  icon: CategoryIconId;
  color: string;
}

export interface RecurringPageData {
  items: RecurringTransaction[];
  categories: CategorySelectOption[];
}

export interface SaveRecurringTransactionInput {
  name: string;
  amount: number;
  type: TransactionType;
  frequency: RecurrenceFrequency;
  categoryId: string;
  nextDate: DateOnlyString;

  /**
   * undefined při editaci znamená:
   * zachovat současnou hodnotu.
   *
   * null znamená:
   * plán nemá plánované datum ukončení.
   */
  endsAt?: DateOnlyString | null;
}

export type UpdateRecurringTransactionInput = Pick<
  SaveRecurringTransactionInput,
  | "name"
  | "amount"
  | "type"
  | "frequency"
  | "categoryId"
  | "nextDate"
  | "endsAt"
>;
