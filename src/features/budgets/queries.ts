import { cache } from "react";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { getCategoryOptions } from "@/features/categories/queries";
import { getTransactionDisplay } from "@/features/transactions/record-display";
import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import { todayDateOnly, utcDateToDateOnly } from "@/lib/date-only";
import { toNumber, withNumberAmounts } from "@/lib/decimal";
import { formatMonthYear } from "@/lib/month-format";
import {
  monthKeyToUtcStart,
  shiftMonthKey,
  utcDateToMonthKey,
  type HistoryPeriod,
} from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import { NEWEST_TRANSACTIONS_FIRST } from "@/lib/transaction-order";
import { hasCategory } from "@/lib/transaction-type";

import { buildBudgetCarryOver } from "./budget-carry-over";
import { buildBudgetPace } from "./budget-pace";
import {
  budgetTrackedExpensesWhere,
  calculateBudgetSpentAmount,
  filterBudgetTransactions,
  sumSpentByCategory,
} from "./budget-spending";
import { isBudgetPinned, pinsOfUser } from "./shown-budget";
import type {
  BudgetCategoryDetail,
  BudgetDetailData,
  BudgetItem,
  BudgetsPageData,
  BudgetTransactionDetail,
} from "./types";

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
  const { userId } = await requireWalletAccess(walletId);

  const monthKey = utcDateToMonthKey(period.start);
  const previousMonthKey = shiftMonthKey(monthKey, -1);

  const [categories, budgetsDb, transactionsDb, previousBudgetsDb] =
    await Promise.all([
      getCategoryOptions(walletId, "expense"),
      prisma.budget.findMany({
        where: {
          walletId,
          startDate: period.start,
          endDate: period.endExclusive,
        },
        include: { categoryLimits: true, pins: pinsOfUser(userId) },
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
  const today = todayDateOnly();

  const budgets: BudgetItem[] = budgetsDb.map((budget) => {
    const totalAmount = toNumber(budget.totalAmount);

    return {
      id: budget.id,
      name: budget.name,
      color: budget.color,
      pinned: isBudgetPinned(budget),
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
      monthLabel: formatMonthYear(previousMonthKey),
      items: carryOverItems,
    },
  };
}

/**
 * Vrátí detail rozpočtu: čerpání celkem i po kategoriích, zahrnuté
 * transakce a zvlášť vyřazené, aby je uživatel mohl do rozpočtu vrátit.
 *
 * Volá ji stránka i její titulek, `cache()` proto dotaz provede jednou.
 *
 * @returns `null`, když rozpočet v peněžence není.
 */
export const getBudgetDetailData = cache(
  async (
    walletId: string,
    budgetId: string,
  ): Promise<BudgetDetailData | null> => {
    const { userId } = await requireWalletAccess(walletId);

    const [budgetDb, categoryOptions] = await Promise.all([
      prisma.budget.findFirst({
        where: { id: budgetId, walletId },
        include: {
          categoryLimits: { include: { category: true } },
          pins: pinsOfUser(userId),
        },
      }),
      getCategoryOptions(walletId, "expense"),
    ]);

    if (!budgetDb) {
      return null;
    }

    const trackedRowsDb = await prisma.transaction.findMany({
      where: budgetTrackedExpensesWhere(budgetDb),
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
      orderBy: NEWEST_TRANSACTIONS_FIRST,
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
    const spentByCategory = sumSpentByCategory(includedTransactions);

    const categories: BudgetCategoryDetail[] = sortByCzechName(
      budgetDb.categoryLimits,
      (limit) => limit.category.name,
    ).map((limit) => ({
      id: limit.id,
      name: limit.category.name,
      spent: spentByCategory.get(limit.categoryId) ?? 0,
      total: toNumber(limit.amount),
      icon: parseCategoryIconId(limit.category.icon, "expense"),
      color: limit.category.color,
    }));

    const toTransactionDetail = (
      transaction: (typeof trackedTransactions)[number],
    ): BudgetTransactionDetail => {
      const { title, subtitle, icon, color } = getTransactionDisplay({
        ...transaction,
        type: "expense",
        savingsGoal: null,
      });

      return {
        id: transaction.id,
        title,
        amount: Math.abs(transaction.amount),
        date: utcDateToDateOnly(transaction.date),
        categoryName: subtitle,
        icon,
        color,
      };
    };

    const monthKey = utcDateToMonthKey(budgetDb.startDate);
    const total = toNumber(budgetDb.totalAmount);
    const transactions = includedTransactions.map(toTransactionDetail);

    return {
      id: budgetDb.id,
      name: budgetDb.name,
      pinned: isBudgetPinned(budgetDb),
      monthKey,
      monthLabel: formatMonthYear(monthKey),
      total,
      spent: calculateBudgetSpentAmount(budgetDb, trackedTransactions),
      categories,
      transactions,
      excludedTransactions: trackedTransactions
        .filter((transaction) => !includedIds.has(transaction.id))
        .map(toTransactionDetail),
      pace: buildBudgetPace({
        monthKey,
        total,
        transactions,
        today: todayDateOnly(),
      }),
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
  },
);
