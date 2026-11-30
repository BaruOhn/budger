import type { DateOnlyString } from "@/lib/dateOnly";

import type { SavingsMovementType } from "@/lib/transaction-type";

export interface SavingsGoal {
  id: string;
  name: string;

  // Připnutý na Přehled (rozhodnutí 20).
  pinned: boolean;
  currentAmount: number;
  targetAmount: number;
  icon: "piggy-bank";
}

// Vklad nebo výběr v seznamu pohybů cíle.
export interface SavingsContributionItem {
  id: string;
  type: SavingsMovementType;
  label: string;
  amount: number;

  /*
   * Kalendářní datum bez časového pásma.
   * Používá se při následné editaci.
   */
  rawDate: DateOnlyString;
}

export interface SavingsContributionGroup {
  id: string;
  monthLabel: string;
  items: SavingsContributionItem[];
}

export interface SavingsPageData {
  goal: SavingsGoal;
  groups: SavingsContributionGroup[];
}

export interface SaveSavingsContributionInput {
  amount: number;
  date: DateOnlyString;
}

// Nový vklad ("deposit") nebo výběr ("withdrawal"); typ se později nemění.
export interface CreateSavingsMovementInput extends SaveSavingsContributionInput {
  type: SavingsMovementType;
}

export interface CreateSavingsGoalInput {
  name: string;
  targetAmount: number;

  initialContribution?: { amount: number; date: DateOnlyString };
}

export interface UpdateSavingsGoalInput {
  name: string;
  targetAmount: number;
}
