import type { UpcomingPayments } from "./upcoming-payments";
import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type { DashboardCardId } from "./dashboard-cards";
import type { ExpenseCategoryShare } from "./expense-categories";
import type { FirstStepsState } from "./first-steps";
import type { TrendMonth } from "./trend";
import type { DailyTips } from "@/features/tips/daily-tip";

/**
 * Příjmy a výdaje vybraného měsíce (kladné částky).
 */
export interface DashboardSummary {
  income: number;
  expenses: number;
  balance: number;

  // Volné peníze peněženky za celou dobu (bez peněz ve spoření).
  walletBalance: number;

  // Z čeho se zůstatek skládá (výpočet v nápovědě „?“), za celou dobu.
  walletTotals: { openingBalance: number; income: number; expenses: number };

  // Peníze ve všech cílech spoření (SAV-5): vklady − výběry za celou dobu.
  savingsTotal: number;

  /*
   * U minulého měsíce den, ke kterému jsou zůstatek a spoření spočtené
   * („31. 5. 2025“, H4); u aktuálního null (stav dnes).
   */
  balanceAsOf: string | null;
}

export interface DashboardBudgetCategory {
  id: string;
  name: string;

  // Barva a ikona kategorie, stejně jako v kartě Výdaje podle kategorií.
  color: string;
  icon: string;
  spentAmount: number;
  limitAmount: number;
  progressPercent: number;
}

/**
 * Aktivní rozpočet vybraného měsíce spolu s čerpáním
 * jeho kategorií – obojí vychází ze stejných transakcí.
 */
export interface DashboardBudget {
  id: string;
  name: string;

  // Barva lišty čerpání (přání uživatelky 9. 12. 2026).
  color: string;
  spentAmount: number;
  totalAmount: number;
  categories: DashboardBudgetCategory[];
}

export interface DashboardSavingsGoal {
  // Odkaz „Detail“ vede do detailu cíle (rozhodnutí 23).
  id: string;
  name: string;

  // Vzhled cíle (S1b): ikona u názvu, lišta v barvě cíle.
  icon: CategoryIconId;
  color: string;
  savedAmount: number;
  targetAmount: number;
}

/**
 * Data skryté karty se nenačítají a jsou null. U rozpočtu a cíle
 * spoření null znamená i „zatím nevytvořen“, proto o zobrazení
 * rozhoduje visibleCards.
 */
export interface DashboardData {
  monthLabel: string;
  visibleCards: DashboardCardId[];
  summary: DashboardSummary | null;

  // Posledních 12 měsíců končících aktuálním měsícem (od nejstaršího).
  trend: TrendMonth[] | null;

  // Největší kategorie výdajů vybraného měsíce a souhrn ostatních.
  expenseCategories: ExpenseCategoryShare[] | null;
  budget: DashboardBudget | null;
  savingsGoal: DashboardSavingsGoal | null;

  // Pravidelné platby v příštích 30 dnech (UX2-5).
  upcomingPayments: UpcomingPayments | null;

  // Dnešní datum v časovém pásmu aplikace (YYYY-MM-DD).
  today: string;

  // Tipy na kartě Tip (NEW-1): seznam ke střídání a tip dne.
  tips: DailyTips | null;

  /*
   * Stav prvních kroků (UX2-6). Null, když je karta skrytá nebo jsou
   * hotové všechny kroky – pak se karta nezobrazí.
   */
  firstSteps: FirstStepsState | null;
}
