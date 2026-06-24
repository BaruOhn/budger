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
      // --- PŘÍJMY (type: "income") ---
      { name: "Výplata", icon: "banknote", type: "income", color: "#10B981", walletId: wallet.id },       // Emerald
      { name: "Podnikání", icon: "briefcase", type: "income", color: "#059669", walletId: wallet.id },     // Muted Emerald
      { name: "Investice", icon: "trending-up", type: "income", color: "#06B6D4", walletId: wallet.id },   // Cyan
      { name: "Dárky", icon: "gift", type: "income", color: "#EC4899", walletId: wallet.id },              // Pink
      { name: "Příspěvky", icon: "hand-helping", type: "income", color: "#14B8A6", walletId: wallet.id },  // Teal
      { name: "Kapesné", icon: "coins", type: "income", color: "#34D399", walletId: wallet.id },           // Light Emerald
      { name: "Vráceno", icon: "undo", type: "income", color: "#A7F3D0", walletId: wallet.id },            // Mint
      { name: "Ostatní příjmy", icon: "plus-circle", type: "income", color: "#6B7280", walletId: wallet.id }, // Gray

      // --- VÝDAJE (type: "expense") ---
      { name: "Bydlení", icon: "home", type: "expense", color: "#3B82F6", walletId: wallet.id },           // Blue
      { name: "Energie a služby", icon: "plug", type: "expense", color: "#60A5FA", walletId: wallet.id },  // Light Blue
      { name: "Potraviny", icon: "shopping-cart", type: "expense", color: "#EF4444", walletId: wallet.id },// Red
      { name: "Restaurace", icon: "utensils", type: "expense", color: "#F97316", walletId: wallet.id },    // Orange
      { name: "Doprava", icon: "car", type: "expense", color: "#F59E0B", walletId: wallet.id },            // Amber
      { name: "Zdraví", icon: "heart-pulse", type: "expense", color: "#10B981", walletId: wallet.id },     // Green
      { name: "Sport", icon: "dumbbell", type: "expense", color: "#84CC16", walletId: wallet.id },         // Lime
      { name: "Drogerie", icon: "sparkles", type: "expense", color: "#06B6D4", walletId: wallet.id },      // Cyan
      { name: "Zábava", icon: "party-popper", type: "expense", color: "#8B5CF6", walletId: wallet.id },    // Violet
      { name: "Oblečení", icon: "shirt", type: "expense", color: "#EC4899", walletId: wallet.id },         // Pink
      { name: "Cestování", icon: "compass", type: "expense", color: "#0EA5E9", walletId: wallet.id },      // Sky
      { name: "Pojištění", icon: "shield-check", type: "expense", color: "#6366F1", walletId: wallet.id }, // Indigo
      { name: "Dárky", icon: "gift", type: "expense", color: "#F43F5E", walletId: wallet.id },             // Rose
      { name: "Předplatné", icon: "refresh-cw", type: "expense", color: "#D946EF", walletId: wallet.id },  // Fuchsia
      { name: "Ostatní výdaje", icon: "help-circle", type: "expense", color: "#9CA3AF", walletId: wallet.id } // Light Gray
    ];

    const defaultTags = [
      { name: "Nezbytné", color: "#EF4444", walletId: wallet.id },
      { name: "Radost", color: "#F59E0B", walletId: wallet.id },
      { name: "Impulzivní", color: "#EC4899", walletId: wallet.id },
      { name: "Nečekané", color: "#8B5CF6", walletId: wallet.id },
      { name: "Káva", color: "#92400E", walletId: wallet.id },
      { name: "Oběd", color: "#EA580C", walletId: wallet.id },
      { name: "Rozvoz", color: "#F97316", walletId: wallet.id },
      { name: "MHD", color: "#0EA5E9", walletId: wallet.id },
      { name: "Palivo", color: "#F59E0B", walletId: wallet.id },
      { name: "Parkování", color: "#6366F1", walletId: wallet.id },
      { name: "Taxi", color: "#14B8A6", walletId: wallet.id },
      { name: "Servis", color: "#64748B", walletId: wallet.id },
      { name: "Kosmetika", color: "#D946EF", walletId: wallet.id },
      { name: "Mazlíčci", color: "#84CC16", walletId: wallet.id },
    ];

    await Promise.all([
      prisma.category.createMany({ data: defaultCategories }),
      prisma.tag.createMany({ data: defaultTags }),
    ]);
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