// src/features/transactions/actions.ts
"use server";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

export async function createTransaction(
  walletId: string, 
  data: {
    amount: number;
    type: "income" | "expense";
    categoryId: string;
    date: Date;
    note?: string;
    tagIds?: string[];
  }
) {
  await requireWalletAccess(walletId);

  const transaction = await prisma.transaction.create({
    data: {
      amount: data.amount,
      type: data.type,
      date: data.date,
      note: data.note,
      walletId, // Přiřazeno k peněžence
      categoryId: data.categoryId,
      tags: data.tagIds && data.tagIds.length > 0 ? {
        connect: data.tagIds.map((id) => ({ id })),
      } : undefined,
    },
  });

  revalidatePath(`/${walletId}/transakce`);
  return transaction;
}

export async function updateTransaction(
  walletId: string,
  transactionId: string, 
  data: {
    amount: number;
    type: "income" | "expense";
    categoryId: string;
    note?: string;
    date: Date;
    tagIds?: string[];
  }
) {
  await requireWalletAccess(walletId);

  const transaction = await prisma.transaction.update({
    where: { id: transactionId, walletId }, // Kontrola walletId zajišťuje bezpečnost
    data: {
      amount: data.amount,
      type: data.type,
      categoryId: data.categoryId,
      note: data.note,
      date: data.date,
      tags: {
        set: data.tagIds ? data.tagIds.map((id) => ({ id })) : [], // Přepíše existující štítky
      },
    },
  });

  revalidatePath(`/${walletId}/transakce`);
  return transaction;
}

export async function deleteTransaction(walletId: string, transactionId: string) {
  await requireWalletAccess(walletId);

  await prisma.transaction.delete({
    where: { id: transactionId, walletId },
  });

  revalidatePath(`/${walletId}/transakce`);
}