import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import { utcDateToDateOnly } from "@/lib/dateOnly";

import {
  parseImportBankId,
  parseImportTransactionType,
  parseRepeatValue,
  parseTransactionImportStatus,
} from "./validation";

import type { ImportReviewData } from "./types";

export async function getTransactionImportReviewData(
  walletId: string,
  importId: string,
): Promise<ImportReviewData> {
  await requireWalletAccess(walletId);

  const [importBatch, categories, tags] = await Promise.all([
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

        rows: {
          orderBy: {
            date: "desc",
          },

          select: {
            id: true,

            date: true,

            amount: true,

            type: true,

            note: true,

            counterparty: true,

            variableSymbol: true,

            categoryId: true,

            tagIds: true,

            repeat: true,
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
      },
    }),

    prisma.tag.findMany({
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
        color: true,
      },
    }),
  ]);

  if (!importBatch) {
    throw new Error("Import nebyl nalezen.");
  }

  return {
    importBatch: {
      id: importBatch.id,

      bankId: parseImportBankId(importBatch.bankId),

      fileName: importBatch.fileName,

      status: parseTransactionImportStatus(importBatch.status),

      rows: importBatch.rows.map((row) => ({
        id: row.id,

        date: utcDateToDateOnly(row.date),

        amount: row.amount,

        type: parseImportTransactionType(row.type),

        note: row.note,

        counterparty: row.counterparty,

        variableSymbol: row.variableSymbol,

        categoryId: row.categoryId,

        tagIds: row.tagIds,

        repeat: parseRepeatValue(row.repeat),
      })),
    },

    options: {
      categories: categories.map((category) => ({
        value: category.id,

        label: category.name,

        type: parseImportTransactionType(category.type),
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
