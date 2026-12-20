import type { RecordAuthor } from "@/lib/record-author";
import type { DateOnlyString } from "@/lib/date-only";

import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { GoalForecast } from "./goal-forecast";
import type { GoalHistoryMonth } from "./goal-history";

import type { SavingsMovementType } from "@/lib/transaction-type";

import type {
  RecurrenceFrequency,
  RecurringTransactionStatus,
} from "@/features/recurring-transactions/types";

export interface SavingsGoal {
  id: string;
  name: string;

  // Připnutý na Přehled (rozhodnutí 20).
  pinned: boolean;
  currentAmount: number;
  targetAmount: number;

  // Vzhled cíle jako u kategorie (rozhodnutí 23, S1b).
  icon: CategoryIconId;
  color: string;

  // Pravidelné vklady do cíle (SAV-6), může jich být víc.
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

  /*
   * Kalendářní datum bez časového pásma.
   * Používá se při následné editaci.
   */
  rawDate: DateOnlyString;

  // Kdo záznam přidal – jen ve sdílené peněžence (NEW-8 S4).
  author: RecordAuthor | null;
}

export interface SavingsContributionGroup {
  id: string;
  monthLabel: string;
  items: SavingsContributionItem[];
}

// Cíl s odhadem splnění – dlaždice na stránce Spoření (rozhodnutí 23).
export interface SavingsGoalListEntry {
  goal: SavingsGoal;
  forecast: GoalForecast;
}

// Stránka Spoření: cíle a kolik se do nich odložilo v aktuálním měsíci.
export interface SavingsPageData {
  goals: SavingsGoalListEntry[];

  // Vklady − výběry s datem v aktuálním měsíci (SAV-8); záporné = víc vybráno.
  savedThisMonth: number;
}

// Detail cíle: navíc všechny pohyby po měsících a stav na konci měsíců (graf).
export interface SavingsGoalDetailData extends SavingsGoalListEntry {
  groups: SavingsContributionGroup[];
  history: GoalHistoryMonth[];
}

export interface SaveSavingsContributionInput {
  amount: number;
  date: DateOnlyString;
}

// Nový vklad ("deposit") nebo výběr ("withdrawal"); typ se později nemění.
export interface CreateSavingsMovementInput extends SaveSavingsContributionInput {
  type: SavingsMovementType;
}

export interface UpdateSavingsGoalInput {
  name: string;
  targetAmount: number;

  // Ikona ze sady kategorií a barva z palety (ověří server).
  icon: string;
  color: string;
}

export interface CreateSavingsGoalInput extends UpdateSavingsGoalInput {
  initialContribution?: { amount: number; date: DateOnlyString };
}

// Splněný cíl, který čeká na gratulaci (SAV-9).
export interface PendingGoalCelebration {
  id: string;
  name: string;
  targetAmount: number;

  // Skutečně naspořeno – může být víc než cílová částka.
  savedAmount: number;
}
