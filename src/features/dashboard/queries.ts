import type { Prisma } from "@prisma/client";

import { budgetCountedExpensesWhere } from "@/features/budgets/budget-spending";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { netSavedAmount } from "@/features/savings/goal-balance";
import { parseGoalIconId } from "@/features/savings/savings-display";
import { getDailyTips } from "@/features/tips/queries";
import { sumWalletBalance } from "@/features/wallets/balance";
import { roundMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import { getTrendEndMonth, TREND_MAX_MONTHS } from "@/lib/charts/trend-period";
import { sortByCzechName } from "@/lib/czech-sort";
import { formatDateOnlyShort } from "@/lib/date-label";
import {
  dateOnlyToUtcDate,
  DAY_MS,
  todayDateOnly,
  utcDateToDateOnly,
} from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { getTrailingMonthKeys, type HistoryPeriod } from "@/lib/month-period";
import { getMonthTotals } from "@/lib/month-totals-query";
import { prisma } from "@/lib/prisma";
import { amountOfType } from "@/lib/transaction-totals";
import { sumByCategory, sumByType } from "@/lib/transaction-totals-query";
import { parseTransactionType } from "@/lib/transaction-type";

import { getVisibleDashboardCards } from "./dashboard-cards";
import {
  buildExpenseCategoryShares,
  type ExpenseCategoryShare,
} from "./expense-categories";
import { areFirstStepsDone, type FirstStepsState } from "./first-steps";
import type {
  DashboardBudget,
  DashboardData,
  DashboardPinOptions,
} from "./types";
import { buildUpcomingPayments, type UpcomingPlan } from "./upcoming-payments";

// Karta rozpočtu ukáže jen kategorie s nejvyšší útratou, celý rozpočet je v detailu.
const DASHBOARD_BUDGET_CATEGORY_LIMIT = 5;

interface MonthWhere {
  walletId: string;
  date: { gte: Date; lt: Date };
}

const BUDGET_INCLUDE = {
  categoryLimits: {
    include: { category: { select: { name: true, color: true, icon: true } } },
  },
} satisfies Prisma.BudgetInclude;

const UPCOMING_PLAN_SELECT = {
  id: true,
  name: true,
  amount: true,
  type: true,
  frequency: true,
  anchorDate: true,
  nextDate: true,
  endsAt: true,
  category: { select: { icon: true, color: true } },
  savingsGoal: { select: { name: true, icon: true, color: true } },
} satisfies Prisma.RecurringTransactionSelect;

/**
 * Vrátí data karet Přehledu pro vybraný měsíc.
 *
 * Data skrytých karet vůbec nenačítáme, místo dotazu předáme do
 * `Promise.all` rovnou prázdnou hodnotu. Součty počítá databáze, do
 * aplikace jednotlivé transakce nepřenášíme.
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
  const showSummary = visibleCards.includes("month-summary");
  const showUpcoming = visibleCards.includes("upcoming-payments");
  const today = todayDateOnly();
  const monthWhere: MonthWhere = {
    walletId,
    date: { gte: period.start, lt: period.endExclusive },
  };

  const [
    monthTotals,
    walletTotals,
    activeBudget,
    latestGoal,
    trend,
    expenseCategories,
    upcomingPlans,
    dailyTips,
    firstStepsState,
  ] = await Promise.all([
    showSummary ? sumByType(monthWhere) : [],

    /*
     * Zůstatek u aktuálního měsíce počítáme za celou dobu. Minulý měsíc
     * ukazujeme v tehdejším kontextu, tedy ke konci toho měsíce.
     */
    showSummary
      ? sumByType(
          period.isCurrentMonth
            ? { walletId }
            : { walletId, date: { lt: period.endExclusive } },
        )
      : [],

    // Připnutý rozpočet měsíce, jinak ten nejdřív založený.
    visibleCards.includes("budget")
      ? prisma.budget.findFirst({
          where: {
            walletId,
            startDate: period.start,
            endDate: period.endExclusive,
          },
          include: BUDGET_INCLUDE,
          orderBy: [{ pinned: "desc" }, { createdAt: "asc" }],
        })
      : null,

    // Cíl není vázaný na měsíc. Připnutý, jinak naposledy upravený.
    visibleCards.includes("savings-goal")
      ? prisma.savingsGoal.findFirst({
          where: { walletId, deletedAt: null },
          select: {
            id: true,
            name: true,
            icon: true,
            color: true,
            targetAmount: true,
          },
          orderBy: [
            { pinned: "desc" },
            { updatedAt: "desc" },
            { createdAt: "desc" },
          ],
        })
      : null,

    visibleCards.includes("trend")
      ? getMonthTotals(
          walletId,
          getTrailingMonthKeys(
            getTrendEndMonth(period.key, today.slice(0, 7)),
            TREND_MAX_MONTHS,
          ),
        )
      : null,

    visibleCards.includes("expense-categories")
      ? getExpenseCategoryShares(monthWhere)
      : null,

    // Smazaný cíl pravidelné vklady nemá, při smazání je ukončíme.
    showUpcoming
      ? prisma.recurringTransaction.findMany({
          where: { walletId, status: "ACTIVE" },
          select: UPCOMING_PLAN_SELECT,
        })
      : [],

    visibleCards.includes("tip") ? getDailyTips(walletId, today, userId) : null,

    visibleCards.includes("first-steps") ? getFirstStepsState(walletId) : null,
  ]);

  const totalIncome = amountOfType(monthTotals, "income");
  const totalExpenses = amountOfType(monthTotals, "expense");
  const openingBalance = toNumber(wallet.openingBalance);

  const [budget, goalTotals] = await Promise.all([
    activeBudget ? getDashboardBudget(activeBudget) : null,

    // Naspořeno jsou vklady minus výběry cíle.
    latestGoal ? sumByType({ savingsGoalId: latestGoal.id }) : [],
  ]);

  return {
    visibleCards,
    trend,
    expenseCategories,
    summary: showSummary
      ? {
          // Součty z JavaScriptu zaokrouhlíme na haléře (0,1 + 0,2 ≠ 0,3).
          income: roundMoneyAmount(totalIncome),
          expenses: roundMoneyAmount(totalExpenses),
          balance: roundMoneyAmount(totalIncome - totalExpenses),
          walletBalance: sumWalletBalance(walletTotals, openingBalance),
          walletTotals: {
            openingBalance,
            income: amountOfType(walletTotals, "income"),
            expenses: amountOfType(walletTotals, "expense"),
          },

          /*
           * Spoření počítáme ze stejných součtů jako zůstatek. Smazané cíle
           * se při smazání vyberou do nuly, takže nic nepřidají.
           */
          savingsTotal: netSavedAmount(walletTotals),
          balanceAsOf: period.isCurrentMonth
            ? null
            : formatDateOnlyShort(
                utcDateToDateOnly(
                  new Date(period.endExclusive.getTime() - DAY_MS),
                ),
              ),
        }
      : null,
    budget,
    savingsGoal: latestGoal
      ? {
          id: latestGoal.id,
          name: latestGoal.name,
          icon: parseGoalIconId(latestGoal.icon),
          color: latestGoal.color,
          savedAmount: netSavedAmount(goalTotals),
          targetAmount: toNumber(latestGoal.targetAmount),
        }
      : null,
    upcomingPayments: showUpcoming
      ? buildUpcomingPayments(
          upcomingPlans.flatMap(toUpcomingPlan),
          dateOnlyToUtcDate(today),
        )
      : null,
    today,
    tips: dailyTips,
    firstSteps:
      firstStepsState && !areFirstStepsDone(firstStepsState)
        ? firstStepsState
        : null,
  };
}

/**
 * Vrátí rozpočet pro kartu s útratou jeho kategorií.
 *
 * Kategorie bereme z limitů rozpočtu, takže ukážeme i kategorii bez
 * útraty a vynecháme ty, které do rozpočtu nepatří. Rozpočet bez
 * kategorií sleduje všechny výdaje, transakce vyřazené z rozpočtu
 * nepočítáme.
 */
async function getDashboardBudget(
  budget: Prisma.BudgetGetPayload<{ include: typeof BUDGET_INCLUDE }>,
): Promise<DashboardBudget> {
  const spentByCategory = await sumByCategory(
    budgetCountedExpensesWhere(budget),
  );
  const spentAmount = [...spentByCategory.values()].reduce(
    (sum, amount) => sum + amount,
    0,
  );

  return {
    id: budget.id,
    name: budget.name,
    color: budget.color,
    spentAmount: roundMoneyAmount(spentAmount),
    totalAmount: toNumber(budget.totalAmount),
    categories: budget.categoryLimits
      .map((limit) => {
        const limitAmount = toNumber(limit.amount);
        const spent = roundMoneyAmount(
          spentByCategory.get(limit.categoryId) ?? 0,
        );

        // Útrata v kategorii s nulovým limitem znamená plnou lištu.
        const rawProgress =
          limitAmount > 0 ? (spent / limitAmount) * 100 : spent > 0 ? 100 : 0;

        return {
          id: limit.categoryId,
          name: limit.category.name,
          color: limit.category.color,
          icon: limit.category.icon,
          spentAmount: spent,
          limitAmount,
          progressPercent: Math.min(rawProgress, 100),
        };
      })
      .sort((a, b) => b.spentAmount - a.spentAmount)
      .slice(0, DASHBOARD_BUDGET_CATEGORY_LIMIT),
  };
}

/**
 * Převede pravidelný plán na termíny karty Nadcházející platby. Pravidelný
 * vklad dostane název, ikonu a barvu cíle.
 */
function toUpcomingPlan(
  plan: Prisma.RecurringTransactionGetPayload<{
    select: typeof UPCOMING_PLAN_SELECT;
  }>,
): UpcomingPlan[] {
  const schedule = {
    id: plan.id,
    amount: toNumber(plan.amount),
    frequency: plan.frequency,
    anchorDate: plan.anchorDate,
    nextDate: plan.nextDate,
    endsAt: plan.endsAt,
  };

  if (plan.savingsGoal) {
    return [
      {
        ...schedule,
        name: `Vklad do: ${plan.savingsGoal.name}`,
        type: "deposit",
        categoryIcon: parseGoalIconId(plan.savingsGoal.icon),
        categoryColor: plan.savingsGoal.color,
      },
    ];
  }

  // Příjem a výdaj mají kategorii vždy (CHECK v databázi), podmínka je pro TypeScript.
  if (!plan.category) {
    return [];
  }

  const type = parseTransactionType(plan.type);

  return [
    {
      ...schedule,
      name: plan.name,
      type,
      categoryIcon: parseCategoryIconId(plan.category.icon, type),
      categoryColor: plan.category.color,
    },
  ];
}

// Zjistí, co už peněženka obsahuje; stačí najít jeden záznam od každého.
async function getFirstStepsState(walletId: string): Promise<FirstStepsState> {
  const [transaction, budget, goal, recurring] = await Promise.all([
    prisma.transaction.findFirst({ where: { walletId }, select: { id: true } }),
    prisma.budget.findFirst({ where: { walletId }, select: { id: true } }),
    prisma.savingsGoal.findFirst({
      where: { walletId, deletedAt: null },
      select: { id: true },
    }),
    prisma.recurringTransaction.findFirst({
      where: { walletId },
      select: { id: true },
    }),
  ]);

  return {
    hasTransaction: transaction !== null,
    hasBudget: budget !== null,
    hasSavingsGoal: goal !== null,
    hasRecurring: recurring !== null,
  };
}

/**
 * Vrátí útratu měsíce podle kategorií pro kartu Výdaje podle kategorií.
 * Sčítá databáze, názvy a barvy načteme jen u kategorií s výdajem.
 */
async function getExpenseCategoryShares(
  monthWhere: MonthWhere,
): Promise<ExpenseCategoryShare[]> {
  const totals = await sumByCategory({ ...monthWhere, type: "expense" });
  const categories =
    totals.size > 0
      ? await prisma.category.findMany({
          where: { id: { in: [...totals.keys()] } },
          select: { id: true, name: true, color: true, icon: true },
        })
      : [];

  return buildExpenseCategoryShares(
    Array.from(totals, ([categoryId, amount]) => ({ categoryId, amount })),
    categories,
  );
}

/**
 * Vrátí rozpočty měsíce a cíle spoření, které jde v Nastavení připnout
 * na Přehled.
 */
export async function getDashboardPinOptions(
  walletId: string,
  period: Pick<HistoryPeriod, "start" | "endExclusive">,
): Promise<DashboardPinOptions> {
  await requireWalletAccess(walletId);

  const [budgets, goals] = await Promise.all([
    prisma.budget.findMany({
      where: {
        walletId,
        startDate: period.start,
        endDate: period.endExclusive,
      },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, pinned: true },
    }),

    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },
      select: { id: true, name: true, pinned: true },
    }),
  ]);

  return { budgets, goals: sortByCzechName(goals, (goal) => goal.name) };
}
