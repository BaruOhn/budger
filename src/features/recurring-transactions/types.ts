import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import type { TransactionTagOption } from "@/features/transactions/types";
import type { DateOnlyString } from "@/lib/date-only";
import type { RecordAuthor } from "@/lib/record-author";
import type { TransactionType } from "@/lib/transaction-type";

// Typ je společný pro celou aplikaci, modul ho jen znovu exportuje.
export type { TransactionType };

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

// Skončený plán smažeme, stav „ukončeno“ proto není.
export type RecurringTransactionStatus = "ACTIVE" | "PAUSED";

// Pravidelná platba s kategorií, nebo pravidelný vklad do cíle spoření.
export type RecurringPlanKind = "payment" | "deposit";

export type RecurringPlanAction = "pause" | "resume" | "delete";

// Část plánu společná pravidelné platbě i vkladu.
export interface RecurringPlan {
  id: string;
  amount: number;
  frequency: RecurrenceFrequency;
  status: RecurringTransactionStatus;

  // Neměnný první výskyt, podle kterého počítáme měsíční a roční termíny.
  anchorDate: DateOnlyString;

  // První dosud nezpracovaný výskyt.
  nextDate: DateOnlyString;

  // Poslední povolený výskyt včetně.
  endsAt: DateOnlyString | null;

  // Kdo plán přidal, jen ve sdílené peněžence.
  author: RecordAuthor | null;
}

export interface RecurringTransaction extends RecurringPlan {
  label: string;
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  categoryIcon: CategoryIconId;
  categoryColor: string;

  // Štítky, které dostane každá vytvořená transakce.
  tagIds: string[];
}

// Vklad nemá název, jmenuje se podle cíle.
export interface RecurringDeposit extends RecurringPlan {
  goalId: string;
  goalName: string;
  goalIcon: CategoryIconId;
  goalColor: string;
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

// Harmonogram odeslaný z okna platby i vkladu.
export interface SaveRecurringPlanInput {
  amount: number;
  frequency: RecurrenceFrequency;
  nextDate: DateOnlyString;

  // Při úpravě `undefined` hodnotu zachová, `null` znamená bez ukončení.
  endsAt?: DateOnlyString | null;
}

export interface SaveRecurringTransactionInput extends SaveRecurringPlanInput {
  name: string;
  type: TransactionType;
  categoryId: string;

  // Při úpravě nahradí celý výběr štítků.
  tagIds?: string[];
}

export interface SaveRecurringDepositInput extends SaveRecurringPlanInput {
  goalId: string;
}
