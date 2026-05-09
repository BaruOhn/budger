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
  rawDate?: string; // PŘIDÁNO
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