import { AddTransactionFormOptions } from "../transactions/types";

/**
 * Příjmy a výdaje vybraného měsíce (kladné částky).
 */
export interface DashboardSummary {
  income: number;
  expenses: number;
  balance: number;
}

export interface DashboardBudgetCategory {
  id: string;
  name: string;
  spentAmount: number;
  limitAmount: number;
  progressPercent: number;
  status: "safe" | "warning" | "danger" | "neutral";
}

/**
 * Aktivní rozpočet vybraného měsíce spolu s čerpáním
 * jeho kategorií – obojí vychází ze stejných transakcí.
 */
export interface DashboardBudget {
  id: string;
  name: string;
  spentAmount: number;
  totalAmount: number;
  categories: DashboardBudgetCategory[];
}

export interface DashboardSavingsGoal {
  name: string;
  savedAmount: number;
  targetAmount: number;
}

export interface DashboardData {
  monthLabel: string;
  summary: DashboardSummary;
  budget: DashboardBudget | null;
  savingsGoal: DashboardSavingsGoal | null;
  tip: string;
  formOptions: AddTransactionFormOptions;
}
