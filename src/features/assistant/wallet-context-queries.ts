import type { Prisma } from "@prisma/client";

import { getYearTotals } from "@/features/history/queries";
import { loadSavingsGoals } from "@/features/savings/queries";
import { requireWalletAccess } from "@/lib/auth-utils";
import { todayDateOnly, type DateOnlyString } from "@/lib/date-only";
import { toNumber, withNumberAmounts } from "@/lib/decimal";
import {
  getTrailingMonthKeys,
  monthKeyToUtcStart,
  resolveHistoryPeriod,
  shiftMonthKey,
  type HistoryPeriod,
} from "@/lib/month-period";
import { getMonthTotals } from "@/lib/month-totals-query";
import { prisma } from "@/lib/prisma";
import { sumByType } from "@/lib/transaction-totals-query";
import { hasCategory } from "@/lib/transaction-type";

import { previousYearSamePeriod } from "./context-helpers";
import type {
  AssistantBudgetContext,
  AssistantCategoryBreakdown,
  AssistantNoteGroup,
  AssistantRecurringPayment,
  AssistantTagTotal,
  AssistantWalletContext,
} from "./types";
import {
  budgetToContext,
  buildContextTotals,
  categoryRowsToContext,
  goalToContext,
  recurringPaymentToContext,
  sumRecurringMonthly,
} from "./wallet-context-records";

// Model dostane vývoj za stejně měsíců jako graf na Přehledu.
const HISTORY_MONTH_COUNT = 12;

// Víc skupin výdajů se stejnou poznámkou by kontext zbytečně prodloužilo.
const NOTE_GROUP_COUNT = 15;

type DateRange = { gte: Date; lt: Date };

// Sečte příjmy a výdaje podle kategorií za období přímo v databázi.
async function groupByCategory(
  walletId: string,
  date: DateRange,
  categoryNameById: ReadonlyMap<string, string>,
): Promise<AssistantCategoryBreakdown> {
  const rows = await prisma.transaction.groupBy({
    by: ["categoryId", "type"],
    where: { walletId, date, type: { in: ["income", "expense"] } },
    _sum: { amount: true },
    _count: { _all: true },
  });

  return categoryRowsToContext(rows, categoryNameById);
}

/*
 * Sečte příjmy a výdaje podle štítků. Transakce může mít víc štítků, součty
 * štítků proto do celku nesčítáme. Vazbu drží tabulka Prismy
 * `_TagToTransaction`, kde `A` je štítek a `B` transakce.
 */
async function groupByTag(
  walletId: string,
  date: DateRange,
): Promise<AssistantTagTotal[]> {
  const rows = await prisma.$queryRaw<
    {
      tagName: string;
      expenses: Prisma.Decimal | null;
      income: Prisma.Decimal | null;
      transactionCount: bigint;
    }[]
  >`
    SELECT tg."name" AS "tagName",
      SUM(t."amount") FILTER (WHERE t."type" = 'expense') AS "expenses",
      SUM(t."amount") FILTER (WHERE t."type" = 'income') AS "income",
      COUNT(*) AS "transactionCount"
    FROM "_TagToTransaction" tt
    JOIN "Tag" tg ON tg."id" = tt."A"
    JOIN "Transaction" t ON t."id" = tt."B"
    WHERE t."walletId" = ${walletId}
      AND t."date" >= ${date.gte} AND t."date" < ${date.lt}
      AND t."type" IN ('income', 'expense')
    GROUP BY tg."id", tg."name"
    ORDER BY "expenses" DESC NULLS LAST
  `;

  return rows.map((row) => ({
    tagName: row.tagName,
    expenses: toNumber(row.expenses),
    income: toNumber(row.income),
    transactionCount: Number(row.transactionCount),
  }));
}

/*
 * Sečte výdaje se stejnou poznámkou v jedné kategorii.
 * Jednotlivé transakce model nedostane, jen tyto součty. Poznámku použitou
 * jen jednou proto vynecháme, její součet by byl jediná transakce. Poznámky
 * porovnáváme bez ohledu na velikost písmen a mezery.
 */
async function groupExpensesByNote(
  walletId: string,
  date: DateRange,
  categoryNameById: ReadonlyMap<string, string>,
): Promise<AssistantNoteGroup[]> {
  const rows = await prisma.$queryRaw<
    {
      note: string;
      categoryId: string;
      amount: Prisma.Decimal;
      transactionCount: bigint;
    }[]
  >`
    SELECT MIN(btrim("note")) AS "note", "categoryId",
      SUM("amount") AS "amount", COUNT(*) AS "transactionCount"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
      AND "type" = 'expense'
      AND "date" >= ${date.gte} AND "date" < ${date.lt}
      AND "categoryId" IS NOT NULL
      AND btrim(coalesce("note", '')) <> ''
    GROUP BY "categoryId", lower(regexp_replace(btrim("note"), '\\s+', ' ', 'g'))
    HAVING COUNT(*) > 1
    ORDER BY "amount" DESC
    LIMIT ${NOTE_GROUP_COUNT}
  `;

  return rows.flatMap((row) => {
    const categoryName = categoryNameById.get(row.categoryId);

    return categoryName
      ? [
          {
            note: row.note,
            categoryName,
            amount: toNumber(row.amount),
            transactionCount: Number(row.transactionCount),
          },
        ]
      : [];
  });
}

// Načte rozpočty měsíce od naposledy použitého a výdaje, ze kterých se čerpají.
async function loadBudgets(
  walletId: string,
  month: Pick<HistoryPeriod, "key" | "start" | "endExclusive">,
  today: DateOnlyString,
): Promise<AssistantBudgetContext[]> {
  const [budgets, expenseRows] = await Promise.all([
    prisma.budget.findMany({
      where: { walletId, startDate: month.start, endDate: month.endExclusive },
      include: {
        categoryLimits: { include: { category: { select: { name: true } } } },
      },
      orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
    }),

    // Čerpání rozpočtů počítáme jako stránka, ta potřebuje jednotlivé výdaje.
    prisma.transaction.findMany({
      where: {
        walletId,
        type: "expense",
        date: { gte: month.start, lt: month.endExclusive },
      },
      select: {
        amount: true,
        date: true,
        categoryId: true,
        budgetExclusions: { select: { budgetId: true } },
      },
    }),
  ]);
  const monthExpenses = withNumberAmounts(expenseRows.filter(hasCategory));

  return budgets.map((budget) =>
    budgetToContext(budget, monthExpenses, { monthKey: month.key, today }),
  );
}

// Načte pravidelné příjmy a výdaje. Vklady do spoření mají cíle u sebe.
async function loadRecurringPayments(
  walletId: string,
): Promise<AssistantRecurringPayment[]> {
  const plans = await prisma.recurringTransaction.findMany({
    // Skončené plány mažeme, v databázi zbývají jen aktivní a pozastavené.
    where: { walletId, savingsGoalId: null },
    select: {
      name: true,
      amount: true,
      type: true,
      frequency: true,
      status: true,
      nextDate: true,
      categoryId: true,
      category: { select: { name: true } },
    },
    orderBy: { nextDate: "asc" },
  });

  return plans.filter(hasCategory).map(recurringPaymentToContext);
}

/**
 * Sestaví kontext peněženky pro asistenta a ověří přístup k ní.
 *
 * Model dostane jen souhrny, žádné jednotlivé transakce. Měsíc a rok
 * určujeme v časovém pásmu aplikace a rozpočty, cíle i pravidelné platby
 * počítáme stejnými funkcemi jako stránky, aby asistent říkal totéž.
 */
export async function getAssistantWalletContext(
  walletId: string,
): Promise<AssistantWalletContext> {
  const { wallet } = await requireWalletAccess(walletId);
  const month = resolveHistoryPeriod(undefined);
  const today = todayDateOnly();
  const year = month.start.getUTCFullYear();
  const monthDate: DateRange = { gte: month.start, lt: month.endExclusive };
  const previousMonthDate: DateRange = {
    gte: monthKeyToUtcStart(shiftMonthKey(month.key, -1)),
    lt: month.start,
  };
  const yearDate: DateRange = {
    gte: new Date(Date.UTC(year, 0, 1)),
    lt: new Date(Date.UTC(year + 1, 0, 1)),
  };
  const previousYearDate = previousYearSamePeriod(month.key);
  const categories = await prisma.category.findMany({
    // Archivované kategorie necháme, starší transakce je můžou mít.
    where: { walletId },
    select: { id: true, name: true },
  });
  const categoryNameById = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  const [
    monthTotals,
    yearTotals,
    previousYearTotals,
    allTimeTotals,
    yearlyTotals,
    monthlyHistory,
    categoriesThisMonth,
    categoriesPreviousMonth,
    categoriesThisYear,
    categoriesPreviousYearSamePeriod,
    tagsThisMonth,
    tagsThisYear,
    expenseGroupsByNoteThisYear,
    budgets,
    { goals },
    recurringPayments,
  ] = await Promise.all([
    sumByType({ walletId, date: monthDate }),
    sumByType({ walletId, date: yearDate }),
    sumByType({ walletId, date: previousYearDate }),

    // Volné peníze a peníze ve spoření počítáme za celou dobu.
    sumByType({ walletId }),

    // Součty po letech jako graf Napříč lety v Historii.
    getYearTotals(walletId),
    getMonthTotals(
      walletId,
      getTrailingMonthKeys(month.key, HISTORY_MONTH_COUNT),
    ),
    groupByCategory(walletId, monthDate, categoryNameById),
    groupByCategory(walletId, previousMonthDate, categoryNameById),
    groupByCategory(walletId, yearDate, categoryNameById),
    groupByCategory(walletId, previousYearDate, categoryNameById),
    groupByTag(walletId, monthDate),
    groupByTag(walletId, yearDate),
    groupExpensesByNote(walletId, yearDate, categoryNameById),
    loadBudgets(walletId, month, today),

    // Naspořenou částku a odhad splnění bereme ze stránky Spoření.
    loadSavingsGoals(walletId),
    loadRecurringPayments(walletId),
  ]);
  const savingsGoals = goals.map(goalToContext);

  return {
    wallet: { name: wallet.name },
    period: {
      today,
      currentMonth: month.key,
      currentMonthLabel: month.label,
      currentYear: year,
      monthsElapsedThisYear: month.start.getUTCMonth() + 1,
    },
    totals: buildContextTotals({
      month: monthTotals,
      year: yearTotals,
      previousYearSamePeriod: previousYearTotals,
      allTime: allTimeTotals,
      openingBalance: toNumber(wallet.openingBalance),
    }),
    yearlyTotals,
    monthlyHistory,
    categoriesThisMonth,
    categoriesPreviousMonth,
    categoriesThisYear,
    categoriesPreviousYearSamePeriod,
    tagsThisMonth,
    tagsThisYear,
    expenseGroupsByNoteThisYear,
    budgets,
    savingsGoals,
    recurringPayments,
    recurringMonthlyTotals: sumRecurringMonthly(
      recurringPayments,
      savingsGoals,
    ),
  };
}
