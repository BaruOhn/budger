"use server";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

export async function createRecurringTransaction(
  walletId: string, 
  data: { name: string; amount: number; type: string; frequency: string; categoryId: string; nextDate: Date }
) {
  await requireWalletAccess(walletId);

  await prisma.recurringTransaction.create({
    data: {
      walletId,
      name: data.name,
      amount: data.amount,
      type: data.type,
      frequency: data.frequency,
      categoryId: data.categoryId,
      nextDate: data.nextDate,
    },
  });

  revalidatePath(`/${walletId}/pravidelne`);
}

export async function updateRecurringTransaction(
  walletId: string, 
  id: string, 
  data: { name: string; amount: number; type: string; frequency: string; categoryId: string; nextDate: Date }
) {
  await requireWalletAccess(walletId);

  await prisma.recurringTransaction.update({
    where: { id, walletId },
    data: {
      name: data.name,
      amount: data.amount,
      type: data.type,
      frequency: data.frequency,
      categoryId: data.categoryId,
      nextDate: data.nextDate,
    },
  });

  revalidatePath(`/${walletId}/pravidelne`);
}

export async function deleteRecurringTransaction(walletId: string, id: string) {
  await requireWalletAccess(walletId);

  await prisma.recurringTransaction.delete({
    where: { id, walletId },
  });

  revalidatePath(`/${walletId}/pravidelne`);
}