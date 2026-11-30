import { prisma } from "@/lib/prisma";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber, withNumberAmounts } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import { utcDateToMonthKey, type HistoryPeriod } from "@/lib/history/period";

import { utcDateToDateOnly } from "@/lib/dateOnly";

import { hasCategory } from "@/lib/transaction-type";

import { calculateBudgetSpentAmount } from "./budgetSpending";

import type {
  BudgetCategoryDetail,
  BudgetCategoryOption,
  BudgetDetailData,
  BudgetItem,
  BudgetsPageData,
  BudgetTransactionDetail,
} from "./types";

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

  const [categoriesDb, budgetsDb, transactionsDb] = await Promise.all([
    prisma.category.findMany({
      where: { walletId, type: "expense" },

      orderBy: { name: "asc" },
    }),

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

        budgetExclusions: { select: { budgetId: true } },
      },
    }),
  ]);

  // Výdaje mají vždy kategorii; filtr to jen potvrdí TypeScriptu.
  const expenses = withNumberAmounts(transactionsDb.filter(hasCategory));

  const budgets: BudgetItem[] = budgetsDb.map((budget) => {
    const categoryLimits: Record<string, number> = {};

    budget.categoryLimits.forEach((limit) => {
      categoryLimits[limit.categoryId] = toNumber(limit.amount);
    });

    const spentAmount = calculateBudgetSpentAmount(budget, expenses);

    return {
      id: budget.id,
      name: budget.name,

      pinned: budget.pinned,

      totalAmount: toNumber(budget.totalAmount),

      spentAmount,

      note: budget.note ?? "",

      editData: {
        id: budget.id,
        name: budget.name,

        totalAmount: toNumber(budget.totalAmount),

        categoryLimits,
      },
    };
  });

  const categories: BudgetCategoryOption[] = categoriesDb.map((category) => ({
    id: category.id,
    name: category.name,

    icon: parseCategoryIconId(category.icon, "expense"),

    color: category.color,

    archived: category.archivedAt !== null,
  }));

  return { budgets, categories };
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

  const budgetDb = await prisma.budget.findFirst({
    where: { id: budgetId, walletId },

    include: { categoryLimits: { include: { category: true } } },
  });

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

      const ratio = total > 0 ? spent / total : 0;

      let status: "safe" | "neutral" | "danger" = "safe";

      if (ratio >= 1) {
        status = "danger";
      } else if (ratio >= 0.8) {
        status = "neutral";
      }

      return {
        id: limit.id,

        name: limit.category.name,

        spent,
        total,
        status,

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

  return {
    name: budgetDb.name,

    monthKey: utcDateToMonthKey(budgetDb.startDate),

    total: toNumber(budgetDb.totalAmount),

    spent: roundMoneyAmount(totalSpent),

    showCategories: categoryDetails.length > 0,

    categories: categoryDetails,

    transactions: transactionsDb.map(toTransactionDetail),

    excludedTransactions: excludedTransactionsDb.map(toTransactionDetail),
  };
}
