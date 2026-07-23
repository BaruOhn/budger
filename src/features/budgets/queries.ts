import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import { utcDateToMonthKey, type HistoryPeriod } from "@/lib/history/period";

import { utcDateToDateOnly } from "@/lib/dateOnly";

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
      where: {
        walletId,
        type: "expense",
      },

      orderBy: {
        name: "asc",
      },
    }),

    prisma.budget.findMany({
      where: {
        walletId,
        startDate: period.start,
        endDate: period.endExclusive,
      },

      include: {
        categoryLimits: true,
      },

      orderBy: [
        {
          lastActivityAt: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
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

        date: {
          gte: period.start,
          lt: period.endExclusive,
        },
      },

      select: {
        amount: true,
        categoryId: true,

        budgetExclusions: {
          select: {
            budgetId: true,
          },
        },
      },
    }),
  ]);

  const budgets: BudgetItem[] = budgetsDb.map((budget) => {
    const categoryLimits: Record<string, number> = {};

    budget.categoryLimits.forEach((limit) => {
      categoryLimits[limit.categoryId] = limit.amount;
    });

    const budgetCategoryIds = new Set(
      budget.categoryLimits.map((limit) => limit.categoryId),
    );

    /*
     * Rozpočet bez kategorií automaticky
     * nesleduje žádné transakce.
     */
    const spentAmount = transactionsDb.reduce((sum, transaction) => {
      if (!budgetCategoryIds.has(transaction.categoryId)) {
        return sum;
      }

      const isExcluded = transaction.budgetExclusions.some(
        (exclusion) => exclusion.budgetId === budget.id,
      );

      if (isExcluded) {
        return sum;
      }

      return sum + Math.abs(transaction.amount);
    }, 0);

    return {
      id: budget.id,
      name: budget.name,

      totalAmount: budget.totalAmount,

      spentAmount,

      note: budget.note ?? "",

      editData: {
        id: budget.id,
        name: budget.name,

        totalAmount: budget.totalAmount,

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

  return {
    budgets,
    categories,
  };
}

/**
 * Načte detail konkrétního rozpočtu.
 *
 * Souhrn i kategoriální čerpání vycházejí
 * ze stejné množiny zahrnutých transakcí.
 */
/**
 * Načte detail konkrétního rozpočtu.
 *
 * Zahrnuté jsou pouze výdajové transakce:
 * - ze stejné peněženky,
 * - z období rozpočtu,
 * - z kategorií nastavených v rozpočtu,
 * - bez explicitního vyloučení.
 */
export async function getBudgetDetailData(
  walletId: string,
  budgetId: string,
): Promise<BudgetDetailData | null> {
  await requireWalletAccess(walletId);

  const budgetDb = await prisma.budget.findFirst({
    where: {
      id: budgetId,
      walletId,
    },

    include: {
      categoryLimits: {
        include: {
          category: true,
        },
      },
    },
  });

  if (!budgetDb) {
    return null;
  }

  const categoryIds = budgetDb.categoryLimits.map((limit) => limit.categoryId);

  /*
   * Rozpočet bez nastavených kategorií
   * automaticky nesleduje žádné transakce.
   */
  const transactionsDb =
    categoryIds.length === 0
      ? []
      : await prisma.transaction.findMany({
          where: {
            walletId,
            type: "expense",

            categoryId: {
              in: categoryIds,
            },

            date: {
              gte: budgetDb.startDate,
              lt: budgetDb.endDate,
            },

            /*
             * Záznam transakce zůstává zachovaný.
             * Výjimka ji odstraní pouze z tohoto
             * konkrétního rozpočtu.
             */
            budgetExclusions: {
              none: {
                budgetId: budgetDb.id,
              },
            },
          },

          select: {
            id: true,
            amount: true,
            date: true,
            note: true,
            categoryId: true,

            category: {
              select: {
                name: true,
                icon: true,
                color: true,
              },
            },
          },

          orderBy: [
            {
              date: "desc",
            },
            {
              createdAt: "desc",
            },
          ],
        });

  const spentByCategory = new Map<string, number>();

  let totalSpent = 0;

  transactionsDb.forEach((transaction) => {
    const amount = Math.abs(transaction.amount);

    totalSpent += amount;

    const currentAmount = spentByCategory.get(transaction.categoryId) ?? 0;

    spentByCategory.set(transaction.categoryId, currentAmount + amount);
  });

  const categoryDetails: BudgetCategoryDetail[] = budgetDb.categoryLimits.map(
    (limit) => {
      const spent = spentByCategory.get(limit.categoryId) ?? 0;

      const total = limit.amount;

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

  const transactions: BudgetTransactionDetail[] = transactionsDb.map(
    (transaction) => ({
      id: transaction.id,

      title: transaction.note?.trim() || transaction.category.name,

      amount: Math.abs(transaction.amount),

      date: utcDateToDateOnly(transaction.date),

      categoryName: transaction.category.name,

      categoryIcon: parseCategoryIconId(transaction.category.icon, "expense"),

      categoryColor: transaction.category.color,
    }),
  );

  return {
    name: budgetDb.name,

    monthKey: utcDateToMonthKey(budgetDb.startDate),

    total: budgetDb.totalAmount,

    spent: totalSpent,

    showCategories: categoryDetails.length > 0,

    categories: categoryDetails,

    transactions,

    history: [],
  };
}
