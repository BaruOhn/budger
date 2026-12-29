import { getCategoryOptions } from "@/features/categories/queries";
import { getSavingsGoalOptions } from "@/features/savings/queries";
import { getTagOptions } from "@/features/tags/queries";
import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import { utcDateToDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import {
  parseTransactionKind,
  parseTransactionType,
} from "@/lib/transaction-type";

import { findPossibleDuplicateRowIds } from "./duplicates";
import type { ImportReviewData, PendingTransactionImport } from "./types";
import {
  parseImportBankId,
  parseRepeatValue,
  parseTransactionImportStatus,
  REPEAT_OPTIONS,
} from "./validation";

/**
 * Načte rozpracovaný import s řádky a možnostmi pro kontrolu: kategorie,
 * cíle spoření, štítky a volby opakování.
 *
 * @returns `null`, když import v peněžence není.
 */
export async function getTransactionImportReviewData(
  walletId: string,
  importId: string,
): Promise<ImportReviewData | null> {
  await requireWalletAccess(walletId);

  const [importBatch, categories, savingsGoals, tags] = await Promise.all([
    prisma.transactionImport.findFirst({
      where: { id: importId, walletId },
      select: {
        id: true,
        bankId: true,
        fileName: true,
        status: true,
        skippedForeignRows: true,
        skippedCurrencies: true,
        rows: {
          /*
           * Řádky ze stejného dne necháme v pořadí z výpisu: `cuid` roste
           * podle pořadí vložení. `createdAt` mají všechny řádky stejné.
           */
          orderBy: [{ date: "desc" }, { id: "asc" }],
          select: {
            id: true,
            date: true,
            amount: true,
            type: true,
            note: true,
            counterparty: true,
            categoryId: true,
            savingsGoalId: true,
            tagIds: true,
            repeat: true,
            excluded: true,
          },
        },
      },
    }),
    getCategoryOptions(walletId),
    // Řádek jde zařadit i jako vklad do cíle nebo výběr z něj.
    getSavingsGoalOptions(walletId),
    getTagOptions(walletId),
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
    categoryId: row.categoryId,
    savingsGoalId: row.savingsGoalId,
    tagIds: row.tagIds,
    repeat: parseRepeatValue(row.repeat),
    excluded: row.excluded,
  }));

  // Duplicity počítáme při každém načtení, aby zahrnuly i import potvrzený v jiném okně.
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
      // Archivovaná kategorie ani štítek nejdou k nové transakci přiřadit.
      categories: categories.filter((category) => !category.archived),
      savingsGoals: sortByCzechName(savingsGoals, (goal) => goal.name),
      tags: tags.filter((tag) => !tag.archived),
      repeats: [...REPEAT_OPTIONS],
    },
  };
}

// Pro hledání duplicit stačí datum, typ a částka transakcí ve stejném období.
async function getTransactionsInRowsDateRange(
  walletId: string,
  rows: readonly { date: Date }[],
) {
  if (rows.length === 0) {
    return [];
  }

  const times = rows.map((row) => row.date.getTime());

  // Všechny typy včetně vkladů a výběrů, porovnáváme směr peněz.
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
 * Načte rozpracované importy peněženky pro stránku Nahrát soubor, aby se
 * k nim uživatel mohl vrátit.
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
