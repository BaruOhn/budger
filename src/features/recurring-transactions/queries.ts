import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import { utcDateToDateOnly } from "@/lib/dateOnly";

import type {
  CategorySelectOption,
  RecurrenceFrequency,
  RecurringPageData,
  RecurringTransaction,
  RecurringTransactionStatus,
  RecurringTransactionType,
} from "./types";

function parseRecurringTransactionType(
  value: string,
): RecurringTransactionType {
  if (value === "income" || value === "expense") {
    return value;
  }

  throw new Error(`Neplatný typ opakované transakce: ${value}`);
}

function parseRecurrenceFrequency(value: string): RecurrenceFrequency {
  if (
    value === "daily" ||
    value === "weekly" ||
    value === "monthly" ||
    value === "yearly"
  ) {
    return value;
  }

  throw new Error(`Neplatná frekvence opakované transakce: ${value}`);
}

function parseRecurringTransactionStatus(
  value: string,
): RecurringTransactionStatus {
  if (value === "ACTIVE" || value === "PAUSED" || value === "ENDED") {
    return value;
  }

  throw new Error(`Neplatný stav opakované transakce: ${value}`);
}

export async function getRecurringPageData(
  walletId: string,
): Promise<RecurringPageData> {
  await requireWalletAccess(walletId);

  const [itemsDb, categoriesDb] = await Promise.all([
    prisma.recurringTransaction.findMany({
      where: {
        walletId,
      },

      orderBy: [
        {
          status: "asc",
        },
        {
          nextDate: "asc",
        },
        {
          name: "asc",
        },
      ],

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

        category: {
          select: {
            name: true,
            icon: true,
            color: true,
          },
        },

        _count: {
          select: {
            occurrences: true,
          },
        },
      },
    }),

    prisma.category.findMany({
      where: {
        walletId,
        archivedAt: null,
      },

      orderBy: {
        name: "asc",
      },

      select: {
        id: true,
        name: true,
        type: true,
        icon: true,
        color: true,
      },
    }),
  ]);

  const items: RecurringTransaction[] = itemsDb.map((item) => {
    const type = parseRecurringTransactionType(item.type);

    return {
      id: item.id,

      label: item.name,

      amount: item.amount,

      type,

      frequency: parseRecurrenceFrequency(item.frequency),

      status: parseRecurringTransactionStatus(item.status),

      categoryId: item.categoryId,

      categoryName: item.category.name,

      categoryIcon: parseCategoryIconId(item.category.icon, type),

      categoryColor: item.category.color,

      anchorDate: utcDateToDateOnly(item.anchorDate),

      nextDate: utcDateToDateOnly(item.nextDate),

      endsAt: item.endsAt ? utcDateToDateOnly(item.endsAt) : null,

      canDelete: item._count.occurrences === 0,
    };
  });

  const categories: CategorySelectOption[] = categoriesDb.map((category) => {
    const type = parseRecurringTransactionType(category.type);

    return {
      id: category.id,

      name: category.name,

      type,

      icon: parseCategoryIconId(category.icon, type),

      color: category.color,
    };
  });

  return {
    items,
    categories,
  };
}
