// src/features/transactions/getAddTransactionFormOptions.ts
import { prisma } from "@/lib/prisma";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import type { AddTransactionFormOptions } from "./types";

import { parseTransactionType } from "./transaction-type";

export async function getAddTransactionFormOptions(
  walletId: string,
): Promise<AddTransactionFormOptions> {
  const [categoriesDb, tagsDb, budgetsDb] = await Promise.all([
    prisma.category.findMany({
      where: {
        walletId,
        archivedAt: null,
      },
      orderBy: [
        {
          type: "asc",
        },
        {
          name: "asc",
        },
      ],
    }),

    prisma.tag.findMany({
      where: {
        walletId,
      },
      orderBy: {
        name: "asc",
      },
    }),

    prisma.budget.findMany({
      where: {
        walletId,
      },
      orderBy: [
        {
          startDate: "desc",
        },
        {
          lastActivityAt: "desc",
        },
      ],
      select: {
        id: true,
        name: true,
        startDate: true,
        categoryLimits: {
          select: {
            categoryId: true,
          },
        },
      },
    }),
  ]);

  return {
    categories: categoriesDb.map((category) => {
      const type = parseTransactionType(category.type);

      return {
        value: category.id,
        label: category.name,
        type,
        color: category.color,

        icon: parseCategoryIconId(category.icon, type),
      };
    }),

    repeats: [
      {
        value: "none",
        label: "Neopakovat",
      },
      {
        value: "weekly",
        label: "Každý týden",
      },
      {
        value: "monthly",
        label: "Každý měsíc",
      },
    ],

    tags: tagsDb.map((tag) => ({
      id: tag.id,
      label: tag.name,
      color: tag.color,
      archived: tag.archivedAt !== null,
    })),

    budgets: budgetsDb.map((budget) => ({
      id: budget.id,
      label: budget.name,

      month: budget.startDate.toISOString().slice(0, 7),

      categoryIds: budget.categoryLimits.map((limit) => limit.categoryId),
    })),
  };
}
