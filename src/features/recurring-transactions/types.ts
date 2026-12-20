import type { RecordAuthor } from "@/lib/record-author";
import type { TransactionTagOption } from "@/features/transactions/types";
import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { DateOnlyString } from "@/lib/date-only";

import type { TransactionType } from "@/lib/transaction-type";

// Typ je společný pro celou aplikaci, tady se jen znovu exportuje.
export type { TransactionType };

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

// Skončený plán se smaže, stav „ukončeno“ proto není.
export type RecurringTransactionStatus = "ACTIVE" | "PAUSED";

export interface RecurringTransaction {
  id: string;
  label: string;
  amount: number;
  type: TransactionType;
  frequency: RecurrenceFrequency;
  status: RecurringTransactionStatus;

  categoryId: string;
  categoryName: string;

  // Štítky, které dostane každá vytvořená transakce.
  tagIds: string[];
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

  // Kdo záznam přidal – jen ve sdílené peněžence (NEW-8 S4).
  author: RecordAuthor | null;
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
  tags: TransactionTagOption[];
}

export interface SaveRecurringTransactionInput {
  name: string;
  amount: number;
  type: TransactionType;
  frequency: RecurrenceFrequency;
  categoryId: string;
  nextDate: DateOnlyString;

  // Štítky plánu; při úpravě se nahradí celým výběrem.
  tagIds?: string[];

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
  | "tagIds"
>;

/*
 * Pravidelný vklad do cíle spoření (SAV-6). Je to stejný plán jako
 * pravidelná platba, jen místo kategorie má cíl a vytváří vklady.
 * Spravuje se ve Spoření, záložka Pravidelné vklady.
 */
export interface RecurringDeposit {
  id: string;
  amount: number;
  frequency: RecurrenceFrequency;
  status: RecurringTransactionStatus;

  goalId: string;
  goalName: string;
  goalIcon: CategoryIconId;
  goalColor: string;

  anchorDate: DateOnlyString;
  nextDate: DateOnlyString;
  endsAt: DateOnlyString | null;

  // Kdo záznam přidal – jen ve sdílené peněžence (NEW-8 S4).
  author: RecordAuthor | null;
}

// Cíl ve výběru okna pravidelného vkladu.
export interface RecurringDepositGoalOption {
  id: string;
  name: string;
  icon: CategoryIconId;
  color: string;
}

export interface RecurringDepositsPageData {
  items: RecurringDeposit[];
  goals: RecurringDepositGoalOption[];
}

export interface SaveRecurringDepositInput {
  goalId: string;
  amount: number;
  frequency: RecurrenceFrequency;
  nextDate: DateOnlyString;

  // Stejně jako u platby: undefined = beze změny, null = bez ukončení.
  endsAt?: DateOnlyString | null;
}
