import { AddTransactionFormOptions } from "../transactions/types";

export interface DashboardOverview {
  monthLabel: string;
  forecastAmount: number;
}

export interface DashboardMetric {
  label: string;
  amount: number;
  tone: "income" | "expense" | "neutral";
}

export interface DashboardInsight {
  title: string;
  message: string;
}

export interface ProgressCardData {
  title: string;
  currentAmount: number;
  targetAmount: number;
  note: string;
  variant: "budget" | "savings";
}

export interface CategoryItem {
  id: string;
  name: string;
  spentAmount: number;
  remainingAmount: number;
  progressPercent: number;
  status: "safe" | "warning" | "danger" | "neutral";
}

export interface DashboardData {
  overview: DashboardOverview;
  income: DashboardMetric;
  expenses: DashboardMetric;
  insight: DashboardInsight;
  budget: ProgressCardData;
  savings: ProgressCardData;
  categories: CategoryItem[];
  formOptions: AddTransactionFormOptions;
}