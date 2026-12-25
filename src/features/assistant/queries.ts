import type { Prisma } from "@prisma/client";

import { buildBudgetPace } from "@/features/budgets/budget-pace";
import {
  calculateBudgetSpentAmount,
  filterBudgetTransactions,
} from "@/features/budgets/budget-spending";
import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";
import { netSavedAmount } from "@/features/savings/goal-balance";
import { loadSavingsGoals } from "@/features/savings/queries";
import { sumWalletBalances } from "@/features/wallets/balance";
import { roundMoneyAmount } from "@/lib/amount";
import { requireApiUserId, requireApiWalletAccess } from "@/lib/api-route";
import {
  APP_TIME_ZONE,
  dateToDateOnlyInTimeZone,
  utcDateToDateOnly,
} from "@/lib/date-only";
import { toNumber, withNumberAmounts } from "@/lib/decimal";
import {
  getTrailingMonthKeys,
  monthKeyToUtcStart,
  resolveHistoryPeriod,
  shiftMonthKey,
} from "@/lib/month-period";
import { buildMonthTotals } from "@/lib/month-totals";
import { prisma } from "@/lib/prisma";
import { hasCategory, type TransactionType } from "@/lib/transaction-type";

import { monthlyEquivalent } from "./context-helpers";
import type {
  AssistantCategoryBreakdown,
  AssistantCategoryTotal,
  AssistantConversationDetail,
  AssistantConversationListItem,
  AssistantNoteGroup,
  AssistantTagTotal,
  AssistantWalletContext,
} from "./types";
import {
  LAST_MESSAGE_PREVIEW_INCLUDE,
  mapAssistantMessage,
  mapConversationListItem,
} from "./utils";

/*
 * Dotazy volají jen API routy asistenta, proto používají API varianty
 * kontrol přístupu, které při chybě vyhodí `ApiError` s HTTP stavem.
 */

// Model dostane vývoj za stejně měsíců jako graf na Přehledu.
const HISTORY_MONTH_COUNT = 12;

// Víc skupin výdajů se stejnou poznámkou by kontext zbytečně prodloužilo.
const NOTE_GROUP_COUNT = 15;

type DateRange = { gte: Date; lt: Date };

type TotalRow = { type: string; _sum: { amount: Prisma.Decimal | null } };

function sumOfType(rows: TotalRow[], type: TransactionType): number {
  return toNumber(rows.find((row) => row.type === type)?._sum.amount);
}

// Vrátí, kolik se za období odložilo, vklady minus výběry.
function savedOfTotals(rows: TotalRow[]): number {
  return netSavedAmount(
    rows.map((row) => ({ type: row.type, amount: toNumber(row._sum.amount) })),
  );
}

// Sečte příjmy a výdaje podle kategorií za období přímo v databázi.
function groupByCategory(walletId: string, date: DateRange) {
  return prisma.transaction.groupBy({
    by: ["categoryId", "type"],
    where: { walletId, date, type: { in: ["income", "expense"] } },
    _sum: { amount: true },
    _count: { _all: true },
  });
}

function toCategoryBreakdown(
  rows: Awaited<ReturnType<typeof groupByCategory>>,
  categoryNameById: ReadonlyMap<string, string>,
): AssistantCategoryBreakdown {
  const ofType = (type: TransactionType): AssistantCategoryTotal[] =>
    rows
      .flatMap((row) => {
        const categoryName =
          row.type === type && row.categoryId !== null
            ? categoryNameById.get(row.categoryId)
            : undefined;

        return categoryName
          ? [
              {
                categoryName,
                amount: toNumber(row._sum.amount),
                transactionCount: row._count._all,
              },
            ]
          : [];
      })
      .sort((a, b) => b.amount - a.amount);

  return { expenses: ofType("expense"), income: ofType("income") };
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
 * Jednotlivé transakce model nedostane, jen tyto součty. Poznámky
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

/**
 * Sestaví kontext peněženky pro asistenta a ověří přístup k ní.
 *
 * Model dostane jen souhrny, žádné jednotlivé transakce. Měsíc a rok
 * určujeme v časovém pásmu aplikace a rozpočty, cíle i pravidelné platby
 * počítáme stejnými funkcemi jako stránky, aby asistent říkal totéž.
 *
 * @throws {ApiError} 401 nebo 404 bez přístupu k peněžence.
 */
export async function getAssistantWalletContext(
  walletId: string,
): Promise<AssistantWalletContext> {
  const { wallet } = await requireApiWalletAccess(walletId);
  const month = resolveHistoryPeriod(undefined);
  const today = dateToDateOnlyInTimeZone(new Date(), APP_TIME_ZONE);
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
  const historyMonthKeys = getTrailingMonthKeys(month.key, HISTORY_MONTH_COUNT);
  const categoryNames = await prisma.category.findMany({
    // Archivované kategorie necháme, starší transakce je můžou mít.
    where: { walletId },
    select: { id: true, name: true },
  });
  const categoryNameById = new Map(
    categoryNames.map((category) => [category.id, category.name]),
  );

  const [
    monthTotals,
    yearTotals,
    allTimeTotals,
    historyRows,
    monthCategoryRows,
    previousMonthCategoryRows,
    yearCategoryRows,
    tagsThisMonth,
    tagsThisYear,
    expenseGroupsByNoteThisYear,
    monthExpenseRows,
    budgets,
    goals,
    recurringPlans,
  ] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId, date: monthDate },
      _sum: { amount: true },
    }),

    prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId, date: yearDate },
      _sum: { amount: true },
    }),

    // Volné peníze a peníze ve spoření počítáme za celou dobu.
    prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId },
      _sum: { amount: true },
    }),

    // Vývoj po měsících načteme i s vklady a výběry.
    prisma.$queryRaw<{ month: string; type: string; amount: Prisma.Decimal }[]>`
      SELECT to_char("date", 'YYYY-MM') AS "month", "type", SUM("amount") AS "amount"
      FROM "Transaction"
      WHERE "walletId" = ${walletId}
        AND "date" >= ${monthKeyToUtcStart(historyMonthKeys[0])}
        AND "date" < ${month.endExclusive}
      GROUP BY 1, 2
    `,

    groupByCategory(walletId, monthDate),
    groupByCategory(walletId, previousMonthDate),
    groupByCategory(walletId, yearDate),

    groupByTag(walletId, monthDate),
    groupByTag(walletId, yearDate),

    groupExpensesByNote(walletId, yearDate, categoryNameById),

    // Čerpání rozpočtů počítáme jako stránka, ta potřebuje jednotlivé výdaje.
    prisma.transaction.findMany({
      where: { walletId, type: "expense", date: monthDate },
      select: {
        amount: true,
        date: true,
        categoryId: true,
        budgetExclusions: { select: { budgetId: true } },
      },
    }),

    prisma.budget.findMany({
      where: { walletId, startDate: month.start, endDate: month.endExclusive },
      include: {
        categoryLimits: { include: { category: { select: { name: true } } } },
      },
      orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
    }),

    // Naspořenou částku a odhad splnění bereme ze stránky Spoření.
    loadSavingsGoals(walletId),

    prisma.recurringTransaction.findMany({
      // Skončené plány mažeme, v databázi zbývají jen aktivní a pozastavené.
      where: { walletId },
      select: {
        name: true,
        amount: true,
        type: true,
        frequency: true,
        status: true,
        nextDate: true,
        categoryId: true,
        category: { select: { name: true } },
        savingsGoalId: true,
      },
      orderBy: { nextDate: "asc" },
    }),
  ]);

  const monthExpenses = withNumberAmounts(monthExpenseRows.filter(hasCategory));
  const currentMonthIncome = sumOfType(monthTotals, "income");
  const currentMonthExpenses = sumOfType(monthTotals, "expense");
  const currentYearIncome = sumOfType(yearTotals, "income");
  const currentYearExpenses = sumOfType(yearTotals, "expense");

  const recurringPayments = recurringPlans.filter(hasCategory).map((plan) => {
    const amount = toNumber(plan.amount);
    const frequency = parseRecurrenceFrequency(plan.frequency);

    return {
      name: plan.name,
      amount,
      type: plan.type,
      frequency,
      monthlyAmount: monthlyEquivalent(amount, frequency),
      status: plan.status,
      nextDate: utcDateToDateOnly(plan.nextDate),
      categoryName: plan.category.name,
    };
  });

  // Pravidelné vklady dáme do kontextu k jejich cíli, jeden cíl jich může mít víc.
  const recurringDeposits = recurringPlans.flatMap((plan) => {
    if (!plan.savingsGoalId) {
      return [];
    }

    const amount = toNumber(plan.amount);
    const frequency = parseRecurrenceFrequency(plan.frequency);

    return [
      {
        goalId: plan.savingsGoalId,
        amount,
        frequency,
        monthlyAmount: monthlyEquivalent(amount, frequency),
        status: plan.status,
      },
    ];
  });

  const recurringDepositsOfGoal = (goalId: string) =>
    recurringDeposits
      .filter((deposit) => deposit.goalId === goalId)
      .map(({ amount, frequency, monthlyAmount, status }) => ({
        amount,
        frequency,
        monthlyAmount,
        status,
      }));

  // Sečte měsíční částky aktivních plánů.
  const activeMonthlyTotal = (
    items: readonly { monthlyAmount: number; status: string }[],
  ) =>
    roundMoneyAmount(
      items
        .filter((item) => item.status === "ACTIVE")
        .reduce((sum, item) => sum + item.monthlyAmount, 0),
    );

  return {
    wallet: { name: wallet.name },

    period: {
      today,
      currentMonth: month.key,
      currentMonthLabel: month.label,
      currentYear: year,

      monthsElapsedThisYear: month.start.getUTCMonth() + 1,
    },

    totals: {
      currentMonthIncome,
      currentMonthExpenses,
      currentMonthBalance: roundMoneyAmount(
        currentMonthIncome - currentMonthExpenses,
      ),
      currentMonthSaved: savedOfTotals(monthTotals),
      currentYearIncome,
      currentYearExpenses,
      currentYearBalance: roundMoneyAmount(
        currentYearIncome - currentYearExpenses,
      ),
      currentYearSaved: savedOfTotals(yearTotals),
      walletBalance:
        sumWalletBalances(
          allTimeTotals.map((row) => ({
            walletId,
            type: row.type,
            amount: toNumber(row._sum.amount),
          })),
          // Zůstatek zahrnuje i počáteční zůstatek peněženky.
          new Map([[walletId, toNumber(wallet.openingBalance)]]),
        ).get(walletId) ?? 0,
      savingsTotal: savedOfTotals(allTimeTotals),
    },

    monthlyHistory: buildMonthTotals(
      historyMonthKeys,
      historyRows.map((row) => ({
        month: row.month,
        type: row.type,
        amount: toNumber(row.amount),
      })),
    ),

    categoriesThisMonth: toCategoryBreakdown(
      monthCategoryRows,
      categoryNameById,
    ),
    categoriesPreviousMonth: toCategoryBreakdown(
      previousMonthCategoryRows,
      categoryNameById,
    ),
    categoriesThisYear: toCategoryBreakdown(yearCategoryRows, categoryNameById),

    tagsThisMonth,
    tagsThisYear,

    expenseGroupsByNoteThisYear,

    budgets: budgets.map((budget) => {
      const totalAmount = toNumber(budget.totalAmount);
      const tracked = filterBudgetTransactions(budget, monthExpenses);
      const spentByCategory = new Map<string, number>();

      for (const expense of tracked) {
        spentByCategory.set(
          expense.categoryId,
          roundMoneyAmount(
            (spentByCategory.get(expense.categoryId) ?? 0) + expense.amount,
          ),
        );
      }

      const spentAmount = calculateBudgetSpentAmount(budget, monthExpenses);

      // Tempo čerpání počítáme stejně jako stránka Rozpočty.
      const pace = buildBudgetPace({
        monthKey: month.key,
        total: totalAmount,
        transactions: tracked.map((expense) => ({
          date: utcDateToDateOnly(expense.date),
          amount: expense.amount,
        })),
        today,
      });

      return {
        name: budget.name,
        totalAmount,
        spentAmount,
        remainingAmount: roundMoneyAmount(totalAmount - spentAmount),
        perDayRemaining: pace.perDayRemaining,
        aheadOfPlan: pace.aheadOfPace,
        categoryLimits: budget.categoryLimits.map((limit) => ({
          categoryName: limit.category.name,
          limitAmount: toNumber(limit.amount),
          spentAmount: spentByCategory.get(limit.categoryId) ?? 0,
        })),
      };
    }),

    savingsGoals: goals.goals.map(({ goal, forecast }) => ({
      name: goal.name,
      targetAmount: goal.targetAmount,
      currentAmount: goal.currentAmount,
      remainingAmount: forecast.remaining,
      isReached: forecast.isReached,
      monthlyAverage: forecast.monthlyAverage,
      estimatedCompletionMonth: forecast.estimatedMonthKey,
      recurringDeposits: recurringDepositsOfGoal(goal.id),
    })),

    recurringPayments,

    recurringMonthlyTotals: {
      expenses: activeMonthlyTotal(
        recurringPayments.filter((payment) => payment.type === "expense"),
      ),
      income: activeMonthlyTotal(
        recurringPayments.filter((payment) => payment.type === "income"),
      ),
      savingsDeposits: activeMonthlyTotal(recurringDeposits),
    },
  };
}

/** Vrátí konverzace přihlášeného uživatele v peněžence, od naposledy použité. */
export async function getAssistantConversations(
  walletId: string,
): Promise<AssistantConversationListItem[]> {
  const { userId } = await requireApiWalletAccess(walletId);

  // Konverzace jsou soukromé i ve sdílené peněžence.
  const conversations = await prisma.assistantConversation.findMany({
    where: { walletId, userId },
    orderBy: { updatedAt: "desc" },
    include: LAST_MESSAGE_PREVIEW_INCLUDE,
  });

  return conversations.map(mapConversationListItem);
}

/*
 * Konverzaci hledáme rovnou podle autora a jeho členství v peněžence,
 * po odebrání ze sdílené peněženky k ní tak přístup ztratí. Cizí
 * i neexistující konverzace shodně nenajdeme, z odpovědi proto nejde
 * poznat, jestli konverzace s daným ID existuje.
 */
async function ownedConversationWhere(conversationId: string) {
  const userId = await requireApiUserId();

  return {
    id: conversationId,
    userId,
    wallet: { members: { some: { userId } } },
  };
}

/**
 * Vrátí konverzaci se všemi zprávami.
 *
 * @returns `null` u cizí nebo neexistující konverzace.
 */
export async function getAssistantConversationDetail(
  conversationId: string,
): Promise<AssistantConversationDetail | null> {
  const conversation = await prisma.assistantConversation.findFirst({
    where: await ownedConversationWhere(conversationId),
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  if (!conversation) {
    return null;
  }

  return {
    id: conversation.id,
    title: conversation.title,
    messages: conversation.messages.map(mapAssistantMessage),
  };
}

/**
 * Přejmenuje konverzaci a vrátí její položku historie.
 *
 * @returns `null` u cizí nebo neexistující konverzace.
 */
export async function renameAssistantConversation({
  conversationId,
  title,
}: {
  conversationId: string;
  title: string;
}): Promise<AssistantConversationListItem | null> {
  /*
   * Podmíněný `updateMany` ověří vlastnictví a přejmenuje najednou. Mezi
   * kontrolou a úpravou by konverzace mohla zmizet a `update` by spadl.
   */
  const { count } = await prisma.assistantConversation.updateMany({
    where: await ownedConversationWhere(conversationId),
    data: { title },
  });

  if (count === 0) {
    return null;
  }

  const conversation = await prisma.assistantConversation.findUnique({
    where: { id: conversationId },
    include: LAST_MESSAGE_PREVIEW_INCLUDE,
  });

  return conversation ? mapConversationListItem(conversation) : null;
}

/** Smaže konverzaci a vrátí, jestli nějakou našla. */
export async function deleteAssistantConversation(conversationId: string) {
  const { count } = await prisma.assistantConversation.deleteMany({
    where: await ownedConversationWhere(conversationId),
  });

  return count > 0;
}
