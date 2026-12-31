import type { Prisma } from "@prisma/client";

import { budgetCountedExpensesWhere } from "@/features/budgets/budget-spending";
import { findShownBudget, pinsOfUser } from "@/features/budgets/shown-budget";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { netSavedAmount } from "@/features/savings/goal-balance";
import { parseGoalIconId } from "@/features/savings/savings-display";
import { getRecurringPlanDisplay } from "@/features/transactions/record-display";
import { sumWalletBalance } from "@/features/wallets/balance";
import { roundMoneyAmount } from "@/lib/amount";
import { getTrendEndMonth, TREND_MAX_MONTHS } from "@/lib/charts/trend-period";
import { formatDateOnlyShort } from "@/lib/date-label";
import {
  dateOnlyToUtcDate,
  DAY_MS,
  utcDateToDateOnly,
  type DateOnlyString,
} from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { getTrailingMonthKeys, type HistoryPeriod } from "@/lib/month-period";
import type { MonthTotals } from "@/lib/month-totals";
import { getMonthTotals } from "@/lib/month-totals-query";
import { prisma } from "@/lib/prisma";
import { amountOfType } from "@/lib/transaction-totals";
import { sumByCategory, sumByType } from "@/lib/transaction-totals-query";
import { parseTransactionType } from "@/lib/transaction-type";

import {
  buildExpenseCategoryShares,
  type ExpenseCategoryShare,
} from "./expense-categories";
import { areFirstStepsDone, type FirstStepsState } from "./first-steps";
import type {
  DashboardBudget,
  DashboardSavingsGoal,
  DashboardSummary,
} from "./types";
import {
  buildUpcomingPayments,
  type UpcomingPayments,
  type UpcomingPlan,
} from "./upcoming-payments";

/*
 * Každá karta Přehledu má vlastní funkci, která načte jen její data.
 * Přístup k peněžence ověřuje `getDashboardData`, která je volá.
 */

// Karta rozpočtu ukáže jen kategorie s nejvyšší útratou, celý rozpočet je v detailu.
const DASHBOARD_BUDGET_CATEGORY_LIMIT = 5;

type MonthRange = Pick<HistoryPeriod, "start" | "endExclusive">;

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
 * Načte kartu Bilance měsíce. Součty počítá databáze, do aplikace
 * jednotlivé transakce nepřenášíme.
 */
export async function loadMonthSummary(
  walletId: string,
  openingBalance: number,
  period: MonthRange & Pick<HistoryPeriod, "isCurrentMonth">,
): Promise<DashboardSummary> {
  const [monthTotals, walletTotals] = await Promise.all([
    sumByType({
      walletId,
      date: { gte: period.start, lt: period.endExclusive },
    }),

    /*
     * Zůstatek u aktuálního měsíce počítáme za celou dobu. Minulý měsíc
     * ukazujeme v tehdejším kontextu, tedy ke konci toho měsíce.
     */
    sumByType(
      period.isCurrentMonth
        ? { walletId }
        : { walletId, date: { lt: period.endExclusive } },
    ),
  ]);
  const income = amountOfType(monthTotals, "income");
  const expenses = amountOfType(monthTotals, "expense");

  return {
    // Součty z JavaScriptu zaokrouhlíme na haléře (0,1 + 0,2 ≠ 0,3).
    income: roundMoneyAmount(income),
    expenses: roundMoneyAmount(expenses),
    balance: roundMoneyAmount(income - expenses),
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
          utcDateToDateOnly(new Date(period.endExclusive.getTime() - DAY_MS)),
        ),
  };
}

/** Načte graf Příjmy a výdaje, měsíce od nejstaršího. */
export function loadTrend(
  walletId: string,
  period: Pick<HistoryPeriod, "key">,
  today: DateOnlyString,
): Promise<MonthTotals[]> {
  return getMonthTotals(
    walletId,
    getTrailingMonthKeys(
      getTrendEndMonth(period.key, today.slice(0, 7)),
      TREND_MAX_MONTHS,
    ),
  );
}

/**
 * Načte kartu Výdaje podle kategorií. Sčítá databáze, názvy a barvy
 * načteme jen u kategorií s výdajem.
 */
export async function loadExpenseCategories(
  walletId: string,
  period: MonthRange,
): Promise<ExpenseCategoryShare[]> {
  const totals = await sumByCategory({
    walletId,
    type: "expense",
    date: { gte: period.start, lt: period.endExclusive },
  });
  const categories =
    totals.size > 0
      ? await prisma.category.findMany({
          where: { id: { in: [...totals.keys()] } },
          select: { id: true, name: true, color: true, icon: true },
        })
      : [];

  return buildExpenseCategoryShares(
    Array.from(totals, ([categoryId, amount]) => ({ categoryId, amount })),
    categories.map((category) => ({
      ...category,
      icon: parseCategoryIconId(category.icon, "expense"),
    })),
  );
}

/**
 * Načte rozpočet měsíce, který má uživatel připnutý, jinak ten nejdřív
 * založený.
 *
 * @returns `null`, když měsíc rozpočet nemá.
 */
export async function loadBudget(
  walletId: string,
  userId: string,
  period: MonthRange,
): Promise<DashboardBudget | null> {
  const budget = findShownBudget(
    await prisma.budget.findMany({
      where: {
        walletId,
        startDate: period.start,
        endDate: period.endExclusive,
      },
      include: { ...BUDGET_INCLUDE, pins: pinsOfUser(userId) },
      orderBy: { createdAt: "asc" },
    }),
  );

  return budget && toDashboardBudget(budget);
}

/**
 * Doplní k rozpočtu útratu jeho kategorií.
 *
 * Kategorie bereme z limitů rozpočtu, takže ukážeme i kategorii bez
 * útraty a vynecháme ty, které do rozpočtu nepatří. Rozpočet bez
 * kategorií sleduje všechny výdaje, transakce vyřazené z rozpočtu
 * nepočítáme.
 */
async function toDashboardBudget(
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
          icon: parseCategoryIconId(limit.category.icon, "expense"),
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
 * Načte připnutý cíl spoření, jinak naposledy upravený. Cíl není vázaný
 * na měsíc.
 *
 * @param pinnedGoalId cíl, který má uživatel připnutý.
 * @returns `null`, když peněženka cíl nemá.
 */
export async function loadSavingsGoal(
  walletId: string,
  pinnedGoalId: string | null,
): Promise<DashboardSavingsGoal | null> {
  const goals = await prisma.savingsGoal.findMany({
    where: { walletId, deletedAt: null },
    select: {
      id: true,
      name: true,
      icon: true,
      color: true,
      targetAmount: true,
    },
    orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
  });
  const goal = goals.find(({ id }) => id === pinnedGoalId) ?? goals.at(0);

  if (!goal) {
    return null;
  }

  return {
    ...goal,
    icon: parseGoalIconId(goal.icon),
    targetAmount: toNumber(goal.targetAmount),

    // Naspořeno jsou vklady minus výběry cíle.
    savedAmount: netSavedAmount(await sumByType({ savingsGoalId: goal.id })),
  };
}

/** Načte kartu Nadcházející platby z aktivních pravidelných plánů. */
export async function loadUpcomingPayments(
  walletId: string,
  today: DateOnlyString,
): Promise<UpcomingPayments> {
  // Smazaný cíl pravidelné vklady nemá, při smazání je ukončíme.
  const plans = await prisma.recurringTransaction.findMany({
    where: { walletId, status: "ACTIVE" },
    select: UPCOMING_PLAN_SELECT,
  });

  return buildUpcomingPayments(
    plans.map(toUpcomingPlan),
    dateOnlyToUtcDate(today),
  );
}

/**
 * Převede pravidelný plán na termíny karty Nadcházející platby. U vkladu
 * připíšeme před název cíle „Vklad do“, aby nevypadal jako platba.
 */
function toUpcomingPlan(
  plan: Prisma.RecurringTransactionGetPayload<{
    select: typeof UPCOMING_PLAN_SELECT;
  }>,
): UpcomingPlan {
  const { title, icon, color } = getRecurringPlanDisplay(plan);

  return {
    id: plan.id,
    name: plan.savingsGoal ? `Vklad do: ${title}` : title,
    type: plan.savingsGoal ? "deposit" : parseTransactionType(plan.type),
    amount: toNumber(plan.amount),
    frequency: plan.frequency,
    anchorDate: plan.anchorDate,
    nextDate: plan.nextDate,
    endsAt: plan.endsAt,
    icon,
    color,
  };
}

/**
 * Zjistí, které První kroky už peněženka má za sebou. Stačí najít jeden
 * záznam od každého druhu.
 *
 * @returns `null`, když jsou hotové všechny a karta se nemá ukázat.
 */
export async function loadFirstSteps(
  walletId: string,
): Promise<FirstStepsState | null> {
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

  const state = {
    hasTransaction: transaction !== null,
    hasBudget: budget !== null,
    hasSavingsGoal: goal !== null,
    hasRecurring: recurring !== null,
  };

  return areFirstStepsDone(state) ? null : state;
}
