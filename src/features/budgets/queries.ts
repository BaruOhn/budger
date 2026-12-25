import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { monthKeyToUtcStart, shiftMonthKey } from "@/features/dashboard/trend";
import { roundMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import {
  APP_TIME_ZONE,
  dateToDateOnlyInTimeZone,
  utcDateToDateOnly,
} from "@/lib/date-only";
import { toNumber, withNumberAmounts } from "@/lib/decimal";
import { formatMonthName } from "@/lib/month-format";
import { utcDateToMonthKey, type HistoryPeriod } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import { hasCategory } from "@/lib/transaction-type";

import { buildBudgetCarryOver } from "./budget-carry-over";
import { buildBudgetPace } from "./budget-pace";
import {
  calculateBudgetSpentAmount,
  filterBudgetTransactions,
} from "./budget-spending";
import type {
  BudgetCategoryDetail,
  BudgetCategoryOption,
  BudgetDetailData,
  BudgetItem,
  BudgetsPageData,
  BudgetTransactionDetail,
} from "./types";

/**
 * Vrátí výdajové kategorie peněženky pro okno rozpočtu. Archivované
 * vracíme také, okno je ukáže jen u rozpočtu, který je už má.
 */
async function getBudgetCategoryOptions(
  walletId: string,
): Promise<BudgetCategoryOption[]> {
  const categories = await prisma.category.findMany({
    where: { walletId, type: "expense" },
    select: { id: true, name: true, icon: true, color: true, archivedAt: true },
  });

  return sortByCzechName(categories, (category) => category.name).map(
    (category) => ({
      id: category.id,
      name: category.name,
      icon: parseCategoryIconId(category.icon, "expense"),
      color: category.color,
      archived: category.archivedAt !== null,
    }),
  );
}

function getToday() {
  return dateToDateOnlyInTimeZone(new Date(), APP_TIME_ZONE);
}

/**
 * Vrátí rozpočty vybraného měsíce s čerpáním a rozpočty minulého měsíce,
 * které jde převést.
 */
export async function getBudgetsPageData({
  walletId,
  period,
}: {
  walletId: string;
  period: Pick<HistoryPeriod, "start" | "endExclusive">;
}): Promise<BudgetsPageData> {
  await requireWalletAccess(walletId);

  const monthKey = utcDateToMonthKey(period.start);
  const previousMonthKey = shiftMonthKey(monthKey, -1);

  const [categories, budgetsDb, transactionsDb, previousBudgetsDb] =
    await Promise.all([
      getBudgetCategoryOptions(walletId),
      prisma.budget.findMany({
        where: {
          walletId,
          startDate: period.start,
          endDate: period.endExclusive,
        },
        include: { categoryLimits: true },
        orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
      }),
      // Výdaje měsíce načteme jednou a pro každý rozpočet je jen vyfiltrujeme.
      prisma.transaction.findMany({
        where: {
          walletId,
          type: "expense",
          date: { gte: period.start, lt: period.endExclusive },
        },
        select: {
          amount: true,
          categoryId: true,
          date: true,
          budgetExclusions: { select: { budgetId: true } },
        },
      }),
      prisma.budget.findMany({
        where: {
          walletId,
          startDate: monthKeyToUtcStart(previousMonthKey),
          endDate: period.start,
        },
        select: {
          id: true,
          name: true,
          totalAmount: true,
          pinned: true,
          categoryLimits: {
            select: {
              categoryId: true,
              amount: true,
              category: { select: { name: true, archivedAt: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

  // Výdaje mají vždy kategorii, filtr to jen potvrdí TypeScriptu.
  const expenses = withNumberAmounts(transactionsDb.filter(hasCategory));
  const today = getToday();

  const budgets: BudgetItem[] = budgetsDb.map((budget) => {
    const totalAmount = toNumber(budget.totalAmount);

    return {
      id: budget.id,
      name: budget.name,
      color: budget.color,
      pinned: budget.pinned,
      totalAmount,
      spentAmount: calculateBudgetSpentAmount(budget, expenses),
      pace: buildBudgetPace({
        monthKey,
        total: totalAmount,
        transactions: filterBudgetTransactions(budget, expenses).map(
          (transaction) => ({
            date: utcDateToDateOnly(transaction.date),
            amount: Math.abs(transaction.amount),
          }),
        ),
        today,
      }),
    };
  });

  const carryOverItems = buildBudgetCarryOver(
    previousBudgetsDb.map((budget) => ({
      id: budget.id,
      name: budget.name,
      totalAmount: toNumber(budget.totalAmount),
      pinned: budget.pinned,
      limits: budget.categoryLimits.map((limit) => ({
        categoryId: limit.categoryId,
        categoryName: limit.category.name,
        amount: toNumber(limit.amount),
        archived: limit.category.archivedAt !== null,
      })),
    })),
    budgetsDb.map((budget) => budget.name),
  );

  return {
    budgets,
    categories,
    carryOver: {
      monthLabel: formatMonthName(previousMonthKey, {
        month: "long",
        year: "numeric",
      }),
      items: carryOverItems,
    },
  };
}

/**
 * Vrátí detail rozpočtu: čerpání celkem i po kategoriích, zahrnuté
 * transakce a zvlášť vyřazené, aby je uživatel mohl do rozpočtu vrátit.
 *
 * @returns `null`, když rozpočet v peněžence není.
 */
export async function getBudgetDetailData(
  walletId: string,
  budgetId: string,
): Promise<BudgetDetailData | null> {
  await requireWalletAccess(walletId);

  const [budgetDb, categoryOptions] = await Promise.all([
    prisma.budget.findFirst({
      where: { id: budgetId, walletId },
      include: { categoryLimits: { include: { category: true } } },
    }),
    getBudgetCategoryOptions(walletId),
  ]);

  if (!budgetDb) {
    return null;
  }

  const categoryIds = budgetDb.categoryLimits.map((limit) => limit.categoryId);
  const trackedRowsDb = await prisma.transaction.findMany({
    where: {
      walletId,
      type: "expense",
      // Celkový rozpočet bez kategorií sleduje všechny výdaje měsíce.
      ...(categoryIds.length > 0 && { categoryId: { in: categoryIds } }),
      date: { gte: budgetDb.startDate, lt: budgetDb.endDate },
    },
    select: {
      id: true,
      amount: true,
      date: true,
      note: true,
      categoryId: true,
      category: { select: { name: true, icon: true, color: true } },
      budgetExclusions: {
        where: { budgetId: budgetDb.id },
        select: { budgetId: true },
      },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  // Výdaje mají vždy kategorii, filtr to jen potvrdí TypeScriptu.
  const trackedTransactions = withNumberAmounts(
    trackedRowsDb.filter(hasCategory),
  );
  const includedTransactions = filterBudgetTransactions(
    budgetDb,
    trackedTransactions,
  );
  const includedIds = new Set(includedTransactions.map(({ id }) => id));
  const spentByCategory = new Map<string, number>();

  for (const transaction of includedTransactions) {
    spentByCategory.set(
      transaction.categoryId,
      (spentByCategory.get(transaction.categoryId) ?? 0) +
        Math.abs(transaction.amount),
    );
  }

  const categories: BudgetCategoryDetail[] = sortByCzechName(
    budgetDb.categoryLimits,
    (limit) => limit.category.name,
  ).map((limit) => ({
    id: limit.id,
    name: limit.category.name,
    spent: roundMoneyAmount(spentByCategory.get(limit.categoryId) ?? 0),
    total: toNumber(limit.amount),
    icon: parseCategoryIconId(limit.category.icon, "expense"),
    color: limit.category.color,
  }));

  const toTransactionDetail = (
    transaction: (typeof trackedTransactions)[number],
  ): BudgetTransactionDetail => ({
    id: transaction.id,
    title: transaction.note?.trim() || transaction.category.name,
    amount: Math.abs(transaction.amount),
    date: utcDateToDateOnly(transaction.date),
    categoryName: transaction.category.name,
    categoryIcon: parseCategoryIconId(transaction.category.icon, "expense"),
    categoryColor: transaction.category.color,
  });

  const monthKey = utcDateToMonthKey(budgetDb.startDate);
  const total = toNumber(budgetDb.totalAmount);
  const transactions = includedTransactions.map(toTransactionDetail);

  return {
    id: budgetDb.id,
    name: budgetDb.name,
    pinned: budgetDb.pinned,
    monthKey,
    monthLabel: formatMonthName(monthKey, { month: "long", year: "numeric" }),
    total,
    spent: calculateBudgetSpentAmount(budgetDb, trackedTransactions),
    categories,
    transactions,
    excludedTransactions: trackedTransactions
      .filter((transaction) => !includedIds.has(transaction.id))
      .map(toTransactionDetail),
    pace: buildBudgetPace({ monthKey, total, transactions, today: getToday() }),
    editData: {
      id: budgetDb.id,
      name: budgetDb.name,
      color: budgetDb.color,
      totalAmount: total,
      categoryLimits: Object.fromEntries(
        budgetDb.categoryLimits.map((limit) => [
          limit.categoryId,
          toNumber(limit.amount),
        ]),
      ),
    },
    categoryOptions,
  };
}
