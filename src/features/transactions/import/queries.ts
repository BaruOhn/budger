// src/features/transactions/import/queries.ts

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { ImportReviewData } from "./types";
import { utcDateToDateOnly } from "./utils/dateOnly";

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
      include: {
        rows: {
          orderBy: {
            date: "desc",
          },
        },
      },
    }),

    prisma.category.findMany({
      where: { walletId },
      orderBy: { name: "asc" },
    }),

    prisma.tag.findMany({
      where: { walletId },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!importBatch) {
    throw new Error("Import nebyl nalezen.");
  }

  return {
    importBatch: {
      id: importBatch.id,
      bankId: importBatch.bankId,
      fileName: importBatch.fileName,
      status: importBatch.status,

      rows: importBatch.rows.map((row) => ({
        id: row.id,
        date: utcDateToDateOnly(row.date),
        amount: row.amount,
        type: row.type,
        note: row.note,
        counterparty: row.counterparty,
        variableSymbol: row.variableSymbol,
        categoryId: row.categoryId,
        tagIds: row.tagIds,
        repeat: row.repeat,
      })),
    },

    options: {
      categories: categories.map((category) => ({
        value: category.id,
        label: category.name,
        type: category.type,
      })),

      tags: tags.map((tag) => ({
        id: tag.id,
        label: tag.name,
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