// src/features/wallets/actions.ts
"use server";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";
import { DEFAULT_CATEGORIES } from "../categories/default-categories";

export async function createWallet(data: { name: string; color: string; useDefaultCategories: boolean }) {
  const userId = await requireUserId();

  const wallet = await prisma.wallet.create({
    data: {
      name: data.name,
      color: data.color,
      userId,
    },
  });

  if (data.useDefaultCategories) {
    await prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map(
        (category) => ({
          ...category,
          walletId: wallet.id,
        }),
      ),
    });
  }

  revalidatePath("/penezenky");
  return wallet;
}

export async function updateWallet(walletId: string, data: { name: string; color: string }) {
  const userId = await requireUserId();

  const wallet = await prisma.wallet.update({
    where: { id: walletId, userId },
    data: { name: data.name, color: data.color },
  });

  revalidatePath("/penezenky");
  return wallet;
}

export async function deleteWallet(walletId: string) {
  const userId = await requireUserId();

  await prisma.wallet.delete({
    where: { id: walletId, userId },
  });

  revalidatePath("/penezenky");
}

export async function getWallets() {
  const userId = await requireUserId();

  const wallets = await prisma.wallet.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    include: {
      transactions: { select: { amount: true, type: true } }
    }
  });

  return wallets.map(w => {
    const balance = w.transactions.reduce((acc, t) => {
      return t.type === "income" ? acc + t.amount : acc - t.amount;
    }, 0);

    return { id: w.id, name: w.name, color: w.color, balance };
  });
}