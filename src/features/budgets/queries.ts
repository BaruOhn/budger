import { prisma } from "@/lib/prisma";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber, withNumberAmounts } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import {
  HISTORY_TIME_ZONE,
  utcDateToMonthKey,
  type HistoryPeriod,
} from "@/lib/history/period";

import { dateToDateOnlyInTimeZone, utcDateToDateOnly } from "@/lib/date-only";

import { hasCategory } from "@/lib/transaction-type";

import { monthKeyToUtcStart, shiftMonthKey } from "@/features/dashboard/trend";
import { formatMonthKey } from "@/lib/charts/month-chart-format";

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
 * Výdajové kategorie peněženky pro formulář rozpočtu (i archivované,
 * formulář je ukáže jen u rozpočtu, který je už má).
 */
async function getBudgetCategoryOptions(
  walletId: string,
): Promise<BudgetCategoryOption[]> {
  const categories = await prisma.category.findMany({
    where: { walletId, type: "expense" },

    orderBy: { name: "asc" },
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.name,

    icon: parseCategoryIconId(category.icon, "expense"),

    color: category.color,

    archived: category.archivedAt !== null,
  }));
}

interface GetBudgetsPageDataInput {
  walletId: string;

  period: Pick<HistoryPeriod, "start" | "endExclusive">;
}

/**
 * Načte všechny rozpočty vybraného měsíce.
 *
 * Výdaj se do konkrétního rozpočtu započítá,
 * když:
 * - spadá do období rozpočtu,
 * - patří do kategorie nastavené v rozpočtu,
 * - nemá pro tento rozpočet explicitní výjimku.
 */
export async function getBudgetsPageData({
  walletId,
  period,
}: GetBudgetsPageDataInput): Promise<BudgetsPageData> {
  await requireWalletAccess(walletId);

  // Předchozí měsíc kvůli převodu rozpočtů (NEW-5).
  const previousMonthKey = shiftMonthKey(utcDateToMonthKey(period.start), -1);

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

      /*
       * Transakce načteme pouze jednou.
       *
       * Při sestavení každého rozpočtu je
       * vyfiltrujeme podle jeho kategorií
       * a jeho explicitních výjimek.
       */
      prisma.transaction.findMany({
        where: {
          walletId,
          type: "expense",

          date: { gte: period.start, lt: period.endExclusive },
        },

        select: {
          amount: true,
          categoryId: true,

          // Datum kvůli tempu čerpání (kolik zbývá na den).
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

  // Výdaje mají vždy kategorii; filtr to jen potvrdí TypeScriptu.
  const expenses = withNumberAmounts(transactionsDb.filter(hasCategory));

  const monthKey = utcDateToMonthKey(period.start);

  const today = dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE);

  const budgets: BudgetItem[] = budgetsDb.map((budget) => {
    const categoryLimits: Record<string, number> = {};

    budget.categoryLimits.forEach((limit) => {
      categoryLimits[limit.categoryId] = toNumber(limit.amount);
    });

    const spentAmount = calculateBudgetSpentAmount(budget, expenses);

    const totalAmount = toNumber(budget.totalAmount);

    return {
      id: budget.id,
      name: budget.name,

      pinned: budget.pinned,

      totalAmount,

      spentAmount,

      // Tempo čerpání: kolik zbývá na každý zbývající den měsíce.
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

      note: budget.note ?? "",

      editData: {
        id: budget.id,
        name: budget.name,
        color: budget.color,

        totalAmount: toNumber(budget.totalAmount),

        categoryLimits,
      },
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
      monthLabel: formatMonthKey(previousMonthKey, {
        month: "long",
        year: "numeric",
      }),
      items: carryOverItems,
    },
  };
}

/**
 * Načte detail konkrétního rozpočtu.
 *
 * Rozpočet sleduje výdajové transakce:
 * - ze stejné peněženky,
 * - z období rozpočtu,
 * - z kategorií nastavených v rozpočtu (bez kategorií ze všech).
 *
 * Ty bez explicitního vyloučení jsou zahrnuté a počítá se z nich
 * souhrn i čerpání kategorií. Vyloučené se vracejí zvlášť, aby je
 * uživatel mohl do rozpočtu vrátit.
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

    // Pro formulář úpravy přímo v detailu.
    getBudgetCategoryOptions(walletId),
  ]);

  if (!budgetDb) {
    return null;
  }

  const categoryIds = budgetDb.categoryLimits.map((limit) => limit.categoryId);

  /*
   * Rozpočet bez kategorií je celkový a sleduje všechny výdaje
   * měsíce, proto se filtr podle kategorie vynechá.
   */
  const trackedRowsDb = await prisma.transaction.findMany({
    where: {
      walletId,
      type: "expense",

      ...(categoryIds.length > 0 ? { categoryId: { in: categoryIds } } : {}),

      date: { gte: budgetDb.startDate, lt: budgetDb.endDate },
    },

    select: {
      id: true,
      amount: true,
      date: true,
      note: true,
      categoryId: true,

      category: { select: { name: true, icon: true, color: true } },

      // Výjimka jen pro tento rozpočet (prázdné pole = zahrnutá).
      budgetExclusions: {
        where: { budgetId: budgetDb.id },
        select: { budgetId: true },
      },
    },

    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  // Výdaje mají vždy kategorii; filtr to jen potvrdí TypeScriptu.
  const trackedTransactionsDb = trackedRowsDb.filter(hasCategory);

  /*
   * Záznam vyloučené transakce zůstává zachovaný.
   * Výjimka ji odstraní pouze z tohoto rozpočtu.
   */
  const transactionsDb = trackedTransactionsDb.filter(
    (transaction) => transaction.budgetExclusions.length === 0,
  );

  const excludedTransactionsDb = trackedTransactionsDb.filter(
    (transaction) => transaction.budgetExclusions.length > 0,
  );

  const spentByCategory = new Map<string, number>();

  let totalSpent = 0;

  transactionsDb.forEach((transaction) => {
    const amount = Math.abs(toNumber(transaction.amount));

    totalSpent += amount;

    const currentAmount = spentByCategory.get(transaction.categoryId) ?? 0;

    spentByCategory.set(transaction.categoryId, currentAmount + amount);
  });

  const categoryDetails: BudgetCategoryDetail[] = budgetDb.categoryLimits.map(
    (limit) => {
      const spent = roundMoneyAmount(
        spentByCategory.get(limit.categoryId) ?? 0,
      );

      const total = toNumber(limit.amount);

      return {
        id: limit.id,

        name: limit.category.name,

        spent,
        total,

        icon: parseCategoryIconId(limit.category.icon, "expense"),

        color: limit.category.color,
      };
    },
  );

  const toTransactionDetail = (
    transaction: (typeof trackedTransactionsDb)[number],
  ): BudgetTransactionDetail => ({
    id: transaction.id,

    title: transaction.note?.trim() || transaction.category.name,

    amount: Math.abs(toNumber(transaction.amount)),

    date: utcDateToDateOnly(transaction.date),

    categoryName: transaction.category.name,

    categoryIcon: parseCategoryIconId(transaction.category.icon, "expense"),

    categoryColor: transaction.category.color,
  });

  const monthKey = utcDateToMonthKey(budgetDb.startDate);

  const total = toNumber(budgetDb.totalAmount);

  const transactions = transactionsDb.map(toTransactionDetail);

  return {
    id: budgetDb.id,

    name: budgetDb.name,

    pinned: budgetDb.pinned,

    monthKey,

    monthLabel: formatMonthKey(monthKey, { month: "long", year: "numeric" }),

    total,

    spent: roundMoneyAmount(totalSpent),

    showCategories: categoryDetails.length > 0,

    categories: categoryDetails,

    transactions,

    excludedTransactions: excludedTransactionsDb.map(toTransactionDetail),

    pace: buildBudgetPace({
      monthKey,
      total,
      transactions,
      today: dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE),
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
}
