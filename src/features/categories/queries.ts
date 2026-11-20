import { RecurringTransactionStatus } from "@prisma/client";

import { requireWalletAccess } from "@/lib/auth-utils";

import { prisma } from "@/lib/prisma";

import { parseCategoryIconId } from "./category-icon-preset";

import type {
  CategoriesPageData,
  Category,
  CategoryType,
  CategoryUsageSummary,
} from "./types";

function parseCategoryType(value: string): CategoryType {
  if (value === "income" || value === "expense") {
    return value;
  }

  throw new Error(`Neplatný typ kategorie: ${value}`);
}

export async function getCategoriesPageData(
  walletId: string,
): Promise<CategoriesPageData> {
  await requireWalletAccess(walletId);

  const records = await prisma.category.findMany({
    where: { walletId },

    orderBy: { name: "asc" },

    select: {
      id: true,

      name: true,

      type: true,

      color: true,

      icon: true,

      archivedAt: true,

      _count: {
        select: {
          transactions: true,

          recurringTransactions: true,

          budgetLimits: true,
        },
      },
    },
  });

  const categoryIds = records.map((record) => record.id);

  const activeRecurringCounts =
    categoryIds.length > 0
      ? await prisma.recurringTransaction.groupBy({
          by: ["categoryId"],

          where: {
            walletId,

            categoryId: { in: categoryIds },

            status: {
              in: [
                RecurringTransactionStatus.ACTIVE,
                RecurringTransactionStatus.PAUSED,
              ],
            },
          },

          _count: { _all: true },
        })
      : [];

  const activeRecurringCountByCategoryId = new Map(
    activeRecurringCounts.map((record) => [
      record.categoryId,
      record._count._all,
    ]),
  );

  const categories: Category[] = records.map((record) => {
    const type = parseCategoryType(record.type);

    const usage: CategoryUsageSummary = {
      transactions: record._count.transactions,

      recurringTransactions: record._count.recurringTransactions,

      activeRecurringTransactions:
        activeRecurringCountByCategoryId.get(record.id) ?? 0,

      budgetLimits: record._count.budgetLimits,

      // Rozpracované importy se nepočítají (při smazání se kategorie z nich odebere).
      total:
        record._count.transactions +
        record._count.recurringTransactions +
        record._count.budgetLimits,
    };

    return {
      id: record.id,

      name: record.name,

      type,

      color: record.color,

      icon: parseCategoryIconId(record.icon, type),

      archived: record.archivedAt !== null,

      usage,
    };
  });

  return {
    expense: categories.filter(
      (category) => category.type === "expense" && !category.archived,
    ),

    income: categories.filter(
      (category) => category.type === "income" && !category.archived,
    ),

    archivedExpense: categories.filter(
      (category) => category.type === "expense" && category.archived,
    ),

    archivedIncome: categories.filter(
      (category) => category.type === "income" && category.archived,
    ),
  };
}
