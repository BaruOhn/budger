import type { Prisma } from "@prisma/client";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { netSavedAmount } from "@/features/savings/goal-balance";
import { parseGoalIconId } from "@/features/savings/savings-display";
import { getDailyTips } from "@/features/tips/queries";
import { sumWalletBalances } from "@/features/wallets/balance";
import { roundMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import { getTrendEndMonth, TREND_MAX_MONTHS } from "@/lib/charts/trend-period";
import { formatDateOnlyShort } from "@/lib/date-label";
import {
  APP_TIME_ZONE,
  DAY_MS,
  dateOnlyToUtcDate,
  dateToDateOnlyInTimeZone,
  utcDateToDateOnly,
} from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { buildMonthTotals, type MonthTotals } from "@/lib/month-totals";
import {
  getTrailingMonthKeys,
  monthKeyToUtcStart,
  shiftMonthKey,
  type HistoryPeriod,
  type MonthKey,
} from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import { parseTransactionType } from "@/lib/transaction-type";

import { getVisibleDashboardCards } from "./dashboard-cards";
import {
  buildExpenseCategoryShares,
  type ExpenseCategoryShare,
} from "./expense-categories";
import { areFirstStepsDone, type FirstStepsState } from "./first-steps";
import type { DashboardBudget, DashboardData } from "./types";
import { buildUpcomingPayments, type UpcomingPlan } from "./upcoming-payments";

// Karta rozpočtu ukáže jen kategorie s nejvyšší útratou, celý rozpočet je v detailu.
const DASHBOARD_BUDGET_CATEGORY_LIMIT = 5;

interface MonthWhere {
  walletId: string;
  date: { gte: Date; lt: Date };
}

type TypeTotalRow = { type: string; _sum: { amount: Prisma.Decimal | null } };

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
  const todayDateOnly = dateToDateOnlyInTimeZone(new Date(), APP_TIME_ZONE);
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
    showSummary
      ? prisma.transaction.groupBy({
          by: ["type"],
          where: monthWhere,
          _sum: { amount: true },
        })
      : [],

    /*
     * Zůstatek u aktuálního měsíce počítáme za celou dobu. Minulý měsíc
     * ukazujeme v tehdejším kontextu, tedy ke konci toho měsíce.
     */
    showSummary
      ? prisma.transaction.groupBy({
          by: ["type"],
          where: period.isCurrentMonth
            ? { walletId }
            : { walletId, date: { lt: period.endExclusive } },
          _sum: { amount: true },
        })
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
      ? getTrendMonths(
          walletId,
          getTrendEndMonth(period.key, todayDateOnly.slice(0, 7)),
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

    visibleCards.includes("tip")
      ? getDailyTips(walletId, todayDateOnly, userId)
      : null,

    visibleCards.includes("first-steps") ? getFirstStepsState(walletId) : null,
  ]);

  const toTotals = (rows: TypeTotalRow[]) =>
    rows.map((row) => ({
      walletId,
      type: row.type,
      amount: toNumber(row._sum.amount),
    }));
  const monthByType = new Map(
    toTotals(monthTotals).map((total) => [total.type, total.amount]),
  );
  const walletByType = new Map(
    toTotals(walletTotals).map((total) => [total.type, total.amount]),
  );
  const totalIncome = monthByType.get("income") ?? 0;
  const totalExpenses = monthByType.get("expense") ?? 0;
  const openingBalance = toNumber(wallet.openingBalance);

  const [budget, goalTotals] = await Promise.all([
    activeBudget ? getDashboardBudget(activeBudget, monthWhere) : null,

    // Naspořeno jsou vklady minus výběry cíle.
    latestGoal
      ? prisma.transaction.groupBy({
          by: ["type"],
          where: { savingsGoalId: latestGoal.id },
          _sum: { amount: true },
        })
      : [],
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
          walletBalance:
            sumWalletBalances(
              toTotals(walletTotals),
              new Map([[walletId, openingBalance]]),
            ).get(walletId) ?? 0,
          walletTotals: {
            openingBalance,
            income: walletByType.get("income") ?? 0,
            expenses: walletByType.get("expense") ?? 0,
          },

          /*
           * Spoření počítáme ze stejných součtů jako zůstatek. Smazané cíle
           * se při smazání vyberou do nuly, takže nic nepřidají.
           */
          savingsTotal: netSavedAmount(toTotals(walletTotals)),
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
          savedAmount: netSavedAmount(toTotals(goalTotals)),
          targetAmount: toNumber(latestGoal.targetAmount),
        }
      : null,
    upcomingPayments: showUpcoming
      ? buildUpcomingPayments(
          upcomingPlans.flatMap(toUpcomingPlan),
          dateOnlyToUtcDate(todayDateOnly),
        )
      : null,
    today: todayDateOnly,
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
  monthWhere: MonthWhere,
): Promise<DashboardBudget> {
  const categoryIds = budget.categoryLimits.map((limit) => limit.categoryId);
  const spentRows = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      ...monthWhere,
      type: "expense",
      ...(categoryIds.length > 0 && { categoryId: { in: categoryIds } }),
      budgetExclusions: { none: { budgetId: budget.id } },
    },
    _sum: { amount: true },
  });
  const spentByCategory = new Map<string, number>();

  for (const row of spentRows) {
    if (row.categoryId !== null) {
      spentByCategory.set(row.categoryId, toNumber(row._sum.amount));
    }
  }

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
 * Vrátí příjmy a výdaje po měsících pro graf Příjmy a výdaje: 12 měsíců
 * končících měsícem `endMonth`. Kratší období vybere graf v prohlížeči.
 *
 * Seskupit podle měsíce Prisma v `groupBy` neumí, proto SQL dotaz. Hodnoty
 * předáváme jako parametry `$queryRaw`, ne vložením do textu dotazu.
 */
async function getTrendMonths(
  walletId: string,
  endMonth: MonthKey,
): Promise<MonthTotals[]> {
  const monthKeys = getTrailingMonthKeys(endMonth, TREND_MAX_MONTHS);
  const rows = await prisma.$queryRaw<
    { month: string; type: string; amount: Prisma.Decimal }[]
  >`
    SELECT to_char("date", 'YYYY-MM') AS "month", "type", SUM("amount") AS "amount"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
      AND "date" >= ${monthKeyToUtcStart(monthKeys[0])}
      AND "date" < ${monthKeyToUtcStart(shiftMonthKey(endMonth, 1))}
      AND "type" IN ('income', 'expense')
    GROUP BY 1, 2
  `;

  return buildMonthTotals(
    monthKeys,
    rows.map((row) => ({
      month: row.month,
      type: row.type,
      amount: toNumber(row.amount),
    })),
  );
}

/**
 * Vrátí útratu měsíce podle kategorií pro kartu Výdaje podle kategorií.
 * Sčítá databáze, názvy a barvy načteme jen u kategorií s výdajem.
 */
async function getExpenseCategoryShares(
  monthWhere: MonthWhere,
): Promise<ExpenseCategoryShare[]> {
  const totals = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { ...monthWhere, type: "expense" },
    _sum: { amount: true },
  });
  const categoryTotals = totals.flatMap((total) =>
    total.categoryId
      ? [{ categoryId: total.categoryId, amount: toNumber(total._sum.amount) }]
      : [],
  );
  const categories =
    categoryTotals.length > 0
      ? await prisma.category.findMany({
          where: {
            id: { in: categoryTotals.map((total) => total.categoryId) },
          },
          select: { id: true, name: true, color: true, icon: true },
        })
      : [];

  return buildExpenseCategoryShares(categoryTotals, categories);
}
