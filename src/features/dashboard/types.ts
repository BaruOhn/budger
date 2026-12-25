import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import type { DailyTips } from "@/features/tips/daily-tip";
import type { DateOnlyString } from "@/lib/date-only";
import type { MonthTotals } from "@/lib/month-totals";

import type { DashboardCardId } from "./dashboard-cards";
import type { ExpenseCategoryShare } from "./expense-categories";
import type { FirstStepsState } from "./first-steps";
import type { UpcomingPayments } from "./upcoming-payments";

// Příjmy a výdaje vybraného měsíce jsou kladné částky.
export interface DashboardSummary {
  income: number;
  expenses: number;
  balance: number;

  // Volné peníze peněženky, bez peněz ve spoření.
  walletBalance: number;

  // Z čeho se zůstatek skládá, pro výpočet v nápovědě „?“.
  walletTotals: { openingBalance: number; income: number; expenses: number };

  // Peníze ve všech cílech, vklady minus výběry.
  savingsTotal: number;

  // Den, ke kterému jsou spočtené zůstatek a spoření; u aktuálního měsíce `null`.
  balanceAsOf: string | null;
}

export interface DashboardBudgetCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
  spentAmount: number;
  limitAmount: number;
  progressPercent: number;
}

export interface DashboardBudget {
  id: string;
  name: string;
  color: string;
  spentAmount: number;
  totalAmount: number;

  // Kategorie s nejvyšší útratou, nejvýš `DASHBOARD_BUDGET_CATEGORY_LIMIT`.
  categories: DashboardBudgetCategory[];
}

export interface DashboardSavingsGoal {
  id: string;
  name: string;
  icon: CategoryIconId;
  color: string;
  savedAmount: number;
  targetAmount: number;
}

/**
 * Data karet Přehledu.
 *
 * Data skryté karty nenačítáme a jsou `null`. U rozpočtu a cíle `null`
 * znamená i „zatím nevytvořený“, o zobrazení proto rozhoduje `visibleCards`.
 */
export interface DashboardData {
  visibleCards: DashboardCardId[];
  summary: DashboardSummary | null;

  // Posledních 12 měsíců od nejstaršího.
  trend: MonthTotals[] | null;
  expenseCategories: ExpenseCategoryShare[] | null;
  budget: DashboardBudget | null;
  savingsGoal: DashboardSavingsGoal | null;
  upcomingPayments: UpcomingPayments | null;
  today: DateOnlyString;
  tips: DailyTips | null;

  // `null` i tehdy, když jsou všechny kroky hotové a karta se nemá ukázat.
  firstSteps: FirstStepsState | null;
}
