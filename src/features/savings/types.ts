import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import type {
  RecurrenceFrequency,
  RecurringTransactionStatus,
} from "@/features/recurring-transactions/types";
import type { DateOnlyString } from "@/lib/date-only";
import type { RecordAuthor } from "@/lib/record-author";
import type { SavingsMovementType } from "@/lib/transaction-type";

import type { GoalForecast } from "./goal-forecast";
import type { GoalHistoryMonth } from "./goal-history";

export interface SavingsGoal {
  id: string;
  name: string;

  // Připnutý cíl se ukáže na Přehledu.
  pinned: boolean;
  currentAmount: number;
  targetAmount: number;
  icon: CategoryIconId;
  color: string;
  recurringDeposits: GoalRecurringDeposit[];
}

export interface GoalRecurringDeposit {
  id: string;
  amount: number;
  frequency: RecurrenceFrequency;
  status: RecurringTransactionStatus;
}

// Vklad nebo výběr v seznamu pohybů cíle.
export interface SavingsContributionItem {
  id: string;
  type: SavingsMovementType;

  // Den pohybu do podtitulku řádku, např. „2. prosince“.
  dateLabel: string;
  amount: number;

  // Datum pro okno úpravy.
  rawDate: DateOnlyString;

  // Kdo pohyb přidal, jen ve sdílené peněžence.
  author: RecordAuthor | null;
}

export interface SavingsContributionGroup {
  id: string;
  monthLabel: string;
  items: SavingsContributionItem[];
}

export interface SavingsGoalListEntry {
  goal: SavingsGoal;
  forecast: GoalForecast;
}

export interface SavingsPageData {
  goals: SavingsGoalListEntry[];

  // Vklady minus výběry v aktuálním měsíci, záporné znamená víc vybráno.
  savedThisMonth: number;
}

// Detail cíle má navíc pohyby po měsících a stav na konci měsíců pro graf.
export interface SavingsGoalDetailData extends SavingsGoalListEntry {
  groups: SavingsContributionGroup[];
  history: GoalHistoryMonth[];
}

export interface SaveSavingsContributionInput {
  amount: number;
  date: DateOnlyString;
}

// Typ zadáváme jen u nového pohybu, po založení ho neměníme.
export interface CreateSavingsMovementInput extends SaveSavingsContributionInput {
  type: SavingsMovementType;
}

export interface UpdateSavingsGoalInput {
  name: string;
  targetAmount: number;
  icon: string;
  color: string;
}

export interface CreateSavingsGoalInput extends UpdateSavingsGoalInput {
  initialContribution?: { amount: number; date: DateOnlyString };
}

// Splněný cíl, který čeká na gratulaci.
export interface PendingGoalCelebration {
  id: string;
  name: string;
  targetAmount: number;

  // Skutečně naspořeno, může být víc než cílová částka.
  savedAmount: number;
}
