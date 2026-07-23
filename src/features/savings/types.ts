import type {
  DateOnlyString,
} from "@/lib/dateOnly";

export interface SavingsGoal {
  id: string;
  name: string;
  currentAmount: number;
  targetAmount: number;
  icon: "piggy-bank";
}

export interface SavingsContributionItem {
  id: string;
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

export interface CreateSavingsGoalInput {
  name: string;
  targetAmount: number;

  initialContribution?: {
    amount: number;
    date: DateOnlyString;
  };
}

export interface UpdateSavingsGoalInput {
  name: string;
  targetAmount: number;
}