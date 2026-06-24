// src/features/transactions/import/queries.ts

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";

export async function getTransactionImportReviewData(
  walletId: string,
  importId: string
) {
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
    importBatch,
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
        { value: "none", label: "Neopakovat" },
        { value: "weekly", label: "Každý týden" },
        { value: "monthly", label: "Každý měsíc" },
        { value: "yearly", label: "Každý rok" },
      ],
    },
  };
}