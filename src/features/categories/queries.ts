import { RecurringTransactionStatus } from "@prisma/client";

import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import { prisma } from "@/lib/prisma";
import { parseTransactionType } from "@/lib/transaction-type";

import { parseCategoryIconId } from "./category-icon-preset";
import { toCategoryUsage } from "./category-usage";
import type {
  CategoriesPageData,
  Category,
  CategoryOption,
  TransactionType,
} from "./types";

/**
 * Načte kategorie peněženky pro výběr, seřazené podle české abecedy.
 * Přístup k peněžence ověřuje volající.
 *
 * Archivované vracíme taky, volající je vynechá, nebo ukáže jen u záznamu,
 * který je už má.
 *
 * @param type vrátí jen výdajové, nebo příjmové kategorie.
 */
export async function getCategoryOptions(
  walletId: string,
  type?: TransactionType,
): Promise<CategoryOption[]> {
  const records = await prisma.category.findMany({
    where: { walletId, type },
    select: {
      id: true,
      name: true,
      type: true,
      icon: true,
      color: true,
      archivedAt: true,
    },
  });

  return sortByCzechName(
    records.map((record) => {
      const categoryType = parseTransactionType(record.type);

      return {
        id: record.id,
        name: record.name,
        type: categoryType,
        icon: parseCategoryIconId(record.icon, categoryType),
        color: record.color,
        archived: record.archivedAt !== null,
      };
    }),
    (category) => category.name,
  );
}

/**
 * Načte kategorie peněženky pro Nastavení, rozdělené podle typu
 * a archivace, s počty použití.
 */
export async function getCategoriesPageData(
  walletId: string,
): Promise<CategoriesPageData> {
  await requireWalletAccess(walletId);

  const records = await prisma.category.findMany({
    where: { walletId },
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

  const activeRecurringCounts =
    records.length > 0
      ? await prisma.recurringTransaction.groupBy({
          by: ["categoryId"],
          where: {
            walletId,
            categoryId: { in: records.map((record) => record.id) },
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

  const activeRecurringByCategoryId = new Map(
    activeRecurringCounts.map((record) => [
      record.categoryId,
      record._count._all,
    ]),
  );

  const categories = sortByCzechName(
    records.map((record): Category => {
      const type = parseTransactionType(record.type);

      return {
        id: record.id,
        name: record.name,
        type,
        color: record.color,
        icon: parseCategoryIconId(record.icon, type),
        archived: record.archivedAt !== null,
        usage: toCategoryUsage({
          transactions: record._count.transactions,
          recurringTransactions: record._count.recurringTransactions,
          activeRecurringTransactions:
            activeRecurringByCategoryId.get(record.id) ?? 0,
          budgetLimits: record._count.budgetLimits,
        }),
      };
    }),
    (category) => category.name,
  );

  const pick = (type: Category["type"], archived: boolean) =>
    categories.filter(
      (category) => category.type === type && category.archived === archived,
    );

  return {
    expense: pick("expense", false),
    income: pick("income", false),
    archivedExpense: pick("expense", true),
    archivedIncome: pick("income", true),
  };
}
