import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { sortByCzechName } from "@/lib/czech-sort";
import { prisma } from "@/lib/prisma";
import { parseTransactionType } from "@/lib/transaction-type";

import type { AddTransactionFormOptions } from "./types";

/**
 * Načte aktivní kategorie, štítky a rozpočty peněženky pro okno
 * transakce, seřazené podle české abecedy.
 *
 * Archivované štítky vracíme taky: okno je ukáže, jen když je už
 * upravovaná transakce má.
 */
export async function getAddTransactionFormOptions(
  walletId: string,
): Promise<AddTransactionFormOptions> {
  const [categories, tags, budgets] = await Promise.all([
    prisma.category.findMany({ where: { walletId, archivedAt: null } }),
    prisma.tag.findMany({ where: { walletId } }),
    prisma.budget.findMany({
      where: { walletId },
      orderBy: [{ startDate: "desc" }, { lastActivityAt: "desc" }],
      select: {
        id: true,
        name: true,
        startDate: true,
        categoryLimits: { select: { categoryId: true } },
      },
    }),
  ]);

  return {
    categories: sortByCzechName(
      categories.map((category) => {
        const type = parseTransactionType(category.type);

        return {
          value: category.id,
          label: category.name,
          type,
          color: category.color,
          icon: parseCategoryIconId(category.icon, type),
        };
      }),
      (category) => category.label,
    ),
    tags: sortByCzechName(
      tags.map((tag) => ({
        id: tag.id,
        label: tag.name,
        color: tag.color,
        archived: tag.archivedAt !== null,
      })),
      (tag) => tag.label,
    ),
    budgets: budgets.map((budget) => ({
      id: budget.id,
      label: budget.name,
      month: budget.startDate.toISOString().slice(0, 7),
      categoryIds: budget.categoryLimits.map((limit) => limit.categoryId),
    })),
  };
}
