import { prisma } from "@/lib/prisma";

import {
  type ImportTarget,
  suggestImportTags,
  suggestImportTarget,
} from "./auto-categorize";
import {
  buildImportTagHistory,
  buildImportTargetHistory,
} from "./category-history";
import type { ParsedImportTransaction } from "./types";

/*
 * Opakované platby (předplatné, nájem, převod na spořicí účet) jsou mezi
 * posledními několika tisíci transakcí vždy, starší historie návrhy
 * nezlepší.
 */
const IMPORT_HISTORY_LIMIT = 3000;

type SuggestRowDefaults = (
  row: ParsedImportTransaction,
) => ImportTarget & { tagIds: string[] };

/**
 * Načte zařazení starších transakcí peněženky a vrátí funkci, která podle
 * nich řádku výpisu navrhne kategorii (nebo cíl spoření) a štítky.
 *
 * Historii tak sestavíme jednou pro celý výpis, ne pro každý řádek.
 */
export async function loadRowSuggestions(
  walletId: string,
): Promise<SuggestRowDefaults> {
  const [categories, savingsGoals, activeTags, pastTransactions] =
    await Promise.all([
      prisma.category.findMany({
        where: { walletId, archivedAt: null },
        select: { id: true, name: true, type: true },
      }),
      prisma.savingsGoal.findMany({
        where: { walletId, deletedAt: null },
        select: { id: true },
      }),
      prisma.tag.findMany({
        where: { walletId, archivedAt: null },
        select: { id: true },
      }),
      prisma.transaction.findMany({
        where: { walletId, note: { not: null } },
        orderBy: { date: "desc" },
        take: IMPORT_HISTORY_LIMIT,
        select: {
          type: true,
          note: true,
          categoryId: true,
          savingsGoalId: true,
          date: true,
          category: { select: { archivedAt: true } },
          tags: { select: { id: true } },
        },
      }),
    ]);

  const savingsGoalIds = savingsGoals.map((goal) => goal.id);

  // Archivovanou kategorii nenavrhujeme, štítky té platby ale ano.
  const targetHistory = buildImportTargetHistory(
    pastTransactions.filter((transaction) => !transaction.category?.archivedAt),
  );

  const tagHistory = buildImportTagHistory(
    pastTransactions.map(({ type, note, tags }) => ({
      type,
      note,
      tagIds: tags.map((tag) => tag.id),
    })),
    new Set(activeTags.map((tag) => tag.id)),
  );

  return (row) => {
    const target = suggestImportTarget(
      row,
      categories,
      savingsGoalIds,
      targetHistory,
    );

    return { ...target, tagIds: suggestImportTags(row, target, tagHistory) };
  };
}
