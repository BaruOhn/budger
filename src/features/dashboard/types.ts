import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import type { DailyTips } from "@/features/tips/daily-tip";
import type { DateOnlyString } from "@/lib/date-only";
import type { MonthTotals } from "@/lib/month-totals";
import type { RecordAuthor } from "@/lib/record-author";

import type { DashboardCardId } from "./dashboard-cards";
import type { ExpenseCategoryShare } from "./expense-categories";
import type { FirstStepsState } from "./first-steps";
import type { UpcomingPayments } from "./upcoming-payments";
import type { NewsChange } from "./wallet-news";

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
  icon: CategoryIconId;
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

export interface DashboardPinOption {
  id: string;
  name: string;
  pinned: boolean;
}

export interface DashboardPinOptions {
  budgets: DashboardPinOption[];
  goals: DashboardPinOption[];
}

export interface WalletNews {
  /*
   * „Zavřít“ posune `seenUntil` na čas načtení, ne na okamžik kliknutí.
   * Co ostatní přidali mezitím, tak karta ukáže příště.
   */
  loadedAt: string;
  members: WalletNewsMember[];
}

// Čas změny do prohlížeče neposíláme, pořadí už je dané.
export type WalletNewsChange = Omit<NewsChange, "at">;

export interface WalletNewsMember {
  userId: string;
  author: RecordAuthor;

  // Např. „Přidáno: 3 transakce. Upraveno: 1 rozpočet.“
  text: string;

  // Nejnovější změny s odkazy a kolik dalších se nevešlo.
  changes: WalletNewsChange[];
  moreCount: number;
}
