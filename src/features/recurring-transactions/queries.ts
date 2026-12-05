import { parseTransactionType } from "@/lib/transaction-type";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import { utcDateToDateOnly } from "@/lib/dateOnly";

import { parseRecurrenceFrequency } from "./recurrence";

import type {
  CategorySelectOption,
  RecurringPageData,
  RecurringTransaction,
  RecurringTransactionStatus,
} from "./types";

function parseRecurringTransactionStatus(
  value: string,
): RecurringTransactionStatus {
  if (value === "ACTIVE" || value === "PAUSED") {
    return value;
  }

  throw new Error(`Neplatný stav opakované transakce: ${value}`);
}

export async function getRecurringPageData(
  walletId: string,
): Promise<RecurringPageData> {
  await requireWalletAccess(walletId);

  const [itemsDb, categoriesDb, tagsDb] = await Promise.all([
    prisma.recurringTransaction.findMany({
      where: { walletId },

      orderBy: [{ status: "asc" }, { nextDate: "asc" }, { name: "asc" }],

      select: {
        id: true,
        name: true,
        amount: true,
        type: true,
        frequency: true,
        status: true,

        anchorDate: true,
        nextDate: true,
        endsAt: true,

        categoryId: true,

        category: { select: { name: true, icon: true, color: true } },

        tags: { select: { id: true } },
      },
    }),

    prisma.category.findMany({
      where: { walletId, archivedAt: null },

      orderBy: { name: "asc" },

      select: { id: true, name: true, type: true, icon: true, color: true },
    }),

    // Všechny štítky; archivované se ve výběru ukážou jen u plánu, který je má.
    prisma.tag.findMany({
      where: { walletId },

      orderBy: { name: "asc" },

      select: { id: true, name: true, color: true, archivedAt: true },
    }),
  ]);

  const items: RecurringTransaction[] = itemsDb.map((item) => {
    const type = parseTransactionType(item.type);

    return {
      id: item.id,

      label: item.name,

      amount: toNumber(item.amount),

      type,

      frequency: parseRecurrenceFrequency(item.frequency),

      status: parseRecurringTransactionStatus(item.status),

      categoryId: item.categoryId,

      categoryName: item.category.name,

      categoryIcon: parseCategoryIconId(item.category.icon, type),

      categoryColor: item.category.color,

      tagIds: item.tags.map((tag) => tag.id),

      anchorDate: utcDateToDateOnly(item.anchorDate),

      nextDate: utcDateToDateOnly(item.nextDate),

      endsAt: item.endsAt ? utcDateToDateOnly(item.endsAt) : null,
    };
  });

  const categories: CategorySelectOption[] = categoriesDb.map((category) => {
    const type = parseTransactionType(category.type);

    return {
      id: category.id,

      name: category.name,

      type,

      icon: parseCategoryIconId(category.icon, type),

      color: category.color,
    };
  });

  const tags = tagsDb.map((tag) => ({
    id: tag.id,
    label: tag.name,
    color: tag.color,
    archived: tag.archivedAt !== null,
  }));

  return { items, categories, tags };
}
