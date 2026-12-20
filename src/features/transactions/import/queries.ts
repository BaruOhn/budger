import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import {
  parseTransactionKind,
  parseTransactionType,
} from "@/lib/transaction-type";
import { prisma } from "@/lib/prisma";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { utcDateToDateOnly } from "@/lib/date-only";

import {
  parseImportBankId,
  parseRepeatValue,
  parseTransactionImportStatus,
} from "./validation";

import type { ImportReviewData, PendingTransactionImport } from "./types";

import { findPossibleDuplicateRowIds } from "./utils/duplicates";

export async function getTransactionImportReviewData(
  walletId: string,
  importId: string,
): Promise<ImportReviewData | null> {
  await requireWalletAccess(walletId);

  const [importBatch, categories, savingsGoals, tags] = await Promise.all([
    prisma.transactionImport.findFirst({
      where: {
        id: importId,

        walletId,
      },

      select: {
        id: true,

        bankId: true,

        fileName: true,

        status: true,

        skippedForeignRows: true,

        skippedCurrencies: true,

        rows: {
          orderBy: { date: "desc" },

          select: {
            id: true,

            date: true,

            amount: true,

            type: true,

            note: true,

            counterparty: true,

            variableSymbol: true,

            categoryId: true,

            savingsGoalId: true,

            tagIds: true,

            repeat: true,

            excluded: true,
          },
        },
      },
    }),

    prisma.category.findMany({
      where: { walletId, archivedAt: null },

      orderBy: { name: "asc" },

      select: {
        id: true,

        name: true,

        type: true,

        icon: true,

        color: true,
      },
    }),

    // Cíle pro zařazení řádku jako vklad nebo výběr (IMP-SAV).
    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },

      orderBy: { name: "asc" },

      select: { id: true, name: true, icon: true, color: true },
    }),

    prisma.tag.findMany({
      where: { walletId, archivedAt: null },

      orderBy: { name: "asc" },

      select: { id: true, name: true, color: true },
    }),
  ]);

  if (!importBatch) {
    return null;
  }

  const rows = importBatch.rows.map((row) => ({
    id: row.id,

    date: utcDateToDateOnly(row.date),

    amount: toNumber(row.amount),

    type: parseTransactionType(row.type),

    note: row.note,

    counterparty: row.counterparty,

    variableSymbol: row.variableSymbol,

    categoryId: row.categoryId,

    savingsGoalId: row.savingsGoalId,

    tagIds: row.tagIds,

    repeat: parseRepeatValue(row.repeat),

    // Vyřazení uložené tlačítkem „Dokončit později“.
    excluded: row.excluded,
  }));

  /*
   * Duplicity se počítají při každém načtení, takže
   * zohlední i import potvrzený mezitím v jiném okně.
   */
  const duplicateRowIds = findPossibleDuplicateRowIds(
    rows,
    await getTransactionsInRowsDateRange(walletId, importBatch.rows),
  );

  return {
    importBatch: {
      id: importBatch.id,

      bankId: parseImportBankId(importBatch.bankId),

      fileName: importBatch.fileName,

      status: parseTransactionImportStatus(importBatch.status),

      skippedForeignRows: importBatch.skippedForeignRows,

      skippedCurrencies: importBatch.skippedCurrencies,

      rows: rows.map((row) => ({
        ...row,

        possibleDuplicate: duplicateRowIds.has(row.id),
      })),
    },

    options: {
      categories: categories.map((category) => ({
        value: category.id,

        label: category.name,

        type: parseTransactionType(category.type),

        icon: parseCategoryIconId(
          category.icon,
          parseTransactionType(category.type),
        ),

        color: category.color,
      })),

      savingsGoals: savingsGoals.map((goal) => ({
        value: goal.id,

        label: goal.name,

        icon: parseCategoryIconId(goal.icon, "expense"),

        color: goal.color,
      })),

      tags: tags.map((tag) => ({
        id: tag.id,
        label: tag.name,
        color: tag.color,
      })),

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
        {
          value: "yearly",

          label: "Každý rok",
        },
      ],
    },
  };
}

/*
 * Transakce peněženky ve stejném období jako řádky importu
 * (pro hledání duplicit stačí datum, typ a částka).
 */
async function getTransactionsInRowsDateRange(
  walletId: string,
  rows: readonly { date: Date }[],
) {
  if (rows.length === 0) {
    return [];
  }

  const times = rows.map((row) => row.date.getTime());

  // Všechny typy včetně vkladů a výběrů – porovnává se směr peněz.
  const transactions = await prisma.transaction.findMany({
    where: {
      walletId,

      date: {
        gte: new Date(Math.min(...times)),

        lte: new Date(Math.max(...times)),
      },
    },

    select: { date: true, amount: true, type: true },
  });

  return transactions.map((transaction) => ({
    date: utcDateToDateOnly(transaction.date),

    amount: toNumber(transaction.amount),

    type: parseTransactionKind(transaction.type),
  }));
}

/**
 * Rozpracované importy peněženky pro stránku Nahrát soubor,
 * aby se k nim uživatel mohl vrátit nebo je zrušit.
 */
export async function getPendingTransactionImports(
  walletId: string,
): Promise<PendingTransactionImport[]> {
  await requireWalletAccess(walletId);

  const isShared = await isWalletShared(walletId);

  const imports = await prisma.transactionImport.findMany({
    where: { walletId, status: "pending" },

    orderBy: { createdAt: "desc" },

    select: {
      id: true,

      fileName: true,

      createdAt: true,

      _count: { select: { rows: true } },

      createdBy: RECORD_AUTHOR_SELECT,
    },
  });

  return imports.map((importBatch) => ({
    id: importBatch.id,

    fileName: importBatch.fileName,

    createdAt: importBatch.createdAt.toISOString(),

    rowCount: importBatch._count.rows,

    author: toRecordAuthor(importBatch.createdBy, isShared),
  }));
}
