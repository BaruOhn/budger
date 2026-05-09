"use server";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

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
    const defaultCategories = [
      { name: "Potraviny", icon: "food", type: "expense", color: "#EF4444", walletId: wallet.id },
      { name: "Bydlení", icon: "housing", type: "expense", color: "#3B82F6", walletId: wallet.id },
      { name: "Doprava", icon: "transport", type: "expense", color: "#F59E0B", walletId: wallet.id },
      { name: "Zábava", icon: "activity", type: "expense", color: "#8B5CF6", walletId: wallet.id },
      { name: "Výplata", icon: "salary", type: "income", color: "#10B981", walletId: wallet.id },
      { name: "Dary", icon: "health", type: "income", color: "#EC4899", walletId: wallet.id }, 
      { name: "Investice", icon: "other", type: "income", color: "#06B6D4", walletId: wallet.id },
    ];

    const defaultTags = [
      { name: "Nezbytné", color: "#EF4444", walletId: wallet.id },
      { name: "Radost", color: "#F59E0B", walletId: wallet.id },
      { name: "Práce", color: "#3B82F6", walletId: wallet.id },
    ];

    await Promise.all([
      prisma.category.createMany({ data: defaultCategories }),
      prisma.tag.createMany({ data: defaultTags }),
    ]);
  }

  revalidatePath("/penezenky"); // Opravená cesta
  return wallet;
}

export async function updateWallet(walletId: string, data: { name: string; color: string }) {
  const userId = await requireUserId();

  const wallet = await prisma.wallet.update({
    where: { id: walletId, userId }, // userId kontroluje práva
    data: { name: data.name, color: data.color },
  });

  revalidatePath("/penezenky");
  return wallet;
}

export async function deleteWallet(walletId: string) {
  const userId = await requireUserId();

  // Díky onDelete: Cascade se automaticky smažou i transakce, kategorie a štítky!
  await prisma.wallet.delete({
    where: { id: walletId, userId },
  });

  revalidatePath("/penezenky");
}

export async function getWallets() {
  const userId = await requireUserId();
  
  const wallets = await prisma.wallet.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' }, // Starší peněženky budou první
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