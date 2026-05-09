"use server";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

export async function createBudget(
  walletId: string, 
  data: {
    name: string;
    totalAmount: number;
    note?: string;
    startDate: Date;
    endDate: Date;
    // Mapování ID kategorie na zadanou částku
    categoryLimits?: Record<string, number>; 
  }
) {
  await requireWalletAccess(walletId);

  // Příprava dat pro pod-limity (pouze tam, kde uživatel zadal částku > 0)
  const categoryLimitsData = data.categoryLimits 
    ? Object.entries(data.categoryLimits)
        .filter(([_, amount]) => amount > 0)
        .map(([categoryId, amount]) => ({
          categoryId,
          amount,
        }))
    : [];

  const budget = await prisma.budget.create({
    data: {
      walletId,
      name: data.name,
      totalAmount: data.totalAmount,
      note: data.note,
      startDate: data.startDate,
      endDate: data.endDate,
      categoryLimits: {
        create: categoryLimitsData,
      }
    },
  });

  revalidatePath(`/${walletId}/rozpocty`);
  return budget;
}

// Otevři features/budgets/actions.ts a na konec souboru přidej tyto dvě funkce:

export async function updateBudget(
  walletId: string, 
  budgetId: string,
  data: {
    totalAmount: number;
    // Ostatní pole jako jméno, datum, poznámka aktuálně ve formuláři neměníme,
    // ale model by je mohl přijímat. Zatím omezíme jen na to, co se mění z UI.
    categoryLimits?: Record<string, number>; 
  }
) {
  await requireWalletAccess(walletId);

  // 1. Smažeme všechny staré limity pro tento rozpočet
  await prisma.budgetCategoryLimit.deleteMany({
    where: { budgetId }
  });

  // 2. Připravíme nové limity
  const categoryLimitsData = data.categoryLimits 
    ? Object.entries(data.categoryLimits)
        .filter(([_, amount]) => amount > 0)
        .map(([categoryId, amount]) => ({
          categoryId,
          amount,
        }))
    : [];

  // 3. Aktualizujeme rozpočet a vložíme nové limity
  const budget = await prisma.budget.update({
    where: { id: budgetId, walletId },
    data: {
      totalAmount: data.totalAmount,
      categoryLimits: {
        create: categoryLimitsData,
      }
    },
  });

  revalidatePath(`/${walletId}/rozpocty`);
  revalidatePath(`/${walletId}/rozpocty/${budgetId}`);
  return budget;
}

export async function deleteBudget(walletId: string, budgetId: string) {
  await requireWalletAccess(walletId);

  // Díky Cascade se smažou i záznamy v BudgetCategoryLimit
  await prisma.budget.delete({
    where: { id: budgetId, walletId },
  });

  // Upozornění: Pokud mažeme detail stránky, revalidatePath neprovede přesměrování.
  // Přesměrování bude muset udělat klientská komponenta po zavolání této akce.
  revalidatePath(`/${walletId}/rozpocty`);
}