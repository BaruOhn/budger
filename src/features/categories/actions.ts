"use server";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

export async function createCategory(walletId: string, data: { name: string; type: string; icon: string; color: string }) {
  await requireWalletAccess(walletId);

  await prisma.category.create({
    data: {
      name: data.name,
      type: data.type,
      icon: data.icon,
      color: data.color,
      walletId,
    },
  });

  revalidatePath(`/${walletId}/kategorie`);
  revalidatePath(`/${walletId}/transakce`); // Kategorie ovlivňují i modál transakcí
}

export async function updateCategory(walletId: string, categoryId: string, data: { name: string; type: string; icon: string; color: string }) {
  await requireWalletAccess(walletId);

  await prisma.category.update({
    where: { id: categoryId, walletId },
    data: {
      name: data.name,
      type: data.type,
      icon: data.icon,
      color: data.color,
    },
  });

  revalidatePath(`/${walletId}/kategorie`);
  revalidatePath(`/${walletId}/transakce`);
}

export async function deleteCategory(walletId: string, categoryId: string) {
  await requireWalletAccess(walletId);

  await prisma.category.delete({
    where: { id: categoryId, walletId },
  });

  revalidatePath(`/${walletId}/kategorie`);
  revalidatePath(`/${walletId}/transakce`);
}