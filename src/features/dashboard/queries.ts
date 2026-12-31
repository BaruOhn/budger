import { isBudgetPinned, pinsOfUser } from "@/features/budgets/shown-budget";
import { getDailyTips } from "@/features/tips/queries";
import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import { todayDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import type { HistoryPeriod } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";

import {
  loadBudget,
  loadExpenseCategories,
  loadFirstSteps,
  loadMonthSummary,
  loadSavingsGoal,
  loadTrend,
  loadUpcomingPayments,
} from "./card-queries";
import {
  getVisibleDashboardCards,
  type DashboardCardId,
} from "./dashboard-cards";
import type { DashboardData, DashboardPinOptions } from "./types";

/**
 * Vrátí data karet Přehledu pro vybraný měsíc. Data karet, které si
 * uživatel skryl, vůbec nenačítáme.
 */
export async function getDashboardData({
  walletId,
  period,
}: {
  walletId: string;
  period: Pick<
    HistoryPeriod,
    "key" | "start" | "endExclusive" | "isCurrentMonth"
  >;
}): Promise<DashboardData> {
  // Členství se skrytými kartami načetlo už ověření přístupu.
  const { userId, wallet, member } = await requireWalletAccess(walletId);
  const visibleCards = getVisibleDashboardCards(member.hiddenDashboardCards);
  const today = todayDateOnly();

  const loadCard = async <T>(id: DashboardCardId, load: () => Promise<T>) =>
    visibleCards.includes(id) ? load() : null;

  const [
    summary,
    trend,
    expenseCategories,
    budget,
    savingsGoal,
    upcomingPayments,
    tips,
    firstSteps,
  ] = await Promise.all([
    loadCard("month-summary", () =>
      loadMonthSummary(walletId, toNumber(wallet.openingBalance), period),
    ),
    loadCard("trend", () => loadTrend(walletId, period, today)),
    loadCard("expense-categories", () =>
      loadExpenseCategories(walletId, period),
    ),
    loadCard("budget", () => loadBudget(walletId, userId, period)),
    loadCard("savings-goal", () =>
      loadSavingsGoal(walletId, member.pinnedGoalId),
    ),
    loadCard("upcoming-payments", () => loadUpcomingPayments(walletId, today)),
    loadCard("tip", () => getDailyTips(walletId, today, userId)),
    loadCard("first-steps", () => loadFirstSteps(walletId)),
  ]);

  return {
    visibleCards,
    today,
    summary,
    trend,
    expenseCategories,
    budget,
    savingsGoal,
    upcomingPayments,
    tips,
    firstSteps,
  };
}

/**
 * Vrátí rozpočty měsíce a cíle spoření, které si uživatel může v Nastavení
 * připnout na Přehled.
 */
export async function getDashboardPinOptions(
  walletId: string,
  period: Pick<HistoryPeriod, "start" | "endExclusive">,
): Promise<DashboardPinOptions> {
  const { userId, member } = await requireWalletAccess(walletId);

  const [budgets, goals] = await Promise.all([
    prisma.budget.findMany({
      where: {
        walletId,
        startDate: period.start,
        endDate: period.endExclusive,
      },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, pins: pinsOfUser(userId) },
    }),

    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },
      select: { id: true, name: true },
    }),
  ]);

  return {
    budgets: budgets.map((budget) => ({
      id: budget.id,
      name: budget.name,
      pinned: isBudgetPinned(budget),
    })),
    goals: sortByCzechName(goals, (goal) => goal.name).map((goal) => ({
      ...goal,
      pinned: goal.id === member.pinnedGoalId,
    })),
  };
}
