"use server";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

// --- CÍLE SPOŘENÍ (SAVINGS GOAL) ---

export async function createSavingsGoal(walletId: string, data: { name: string; targetAmount: number; initialDeposit?: number }) {
  await requireWalletAccess(walletId);
  const goal = await prisma.savingsGoal.create({
    data: {
      walletId,
      name: data.name,
      targetAmount: data.targetAmount,
      contributions: data.initialDeposit && data.initialDeposit > 0 ? { create: [{ amount: data.initialDeposit }] } : undefined
    },
  });
  revalidatePath(`/${walletId}/sporeni`);
  return goal;
}

export async function updateSavingsGoal(walletId: string, goalId: string, data: { name: string; targetAmount: number }) {
  await requireWalletAccess(walletId);
  const goal = await prisma.savingsGoal.update({
    where: { id: goalId, walletId },
    data: { name: data.name, targetAmount: data.targetAmount },
  });
  revalidatePath(`/${walletId}/sporeni`);
  return goal;
}

export async function deleteSavingsGoal(walletId: string, goalId: string) {
  await requireWalletAccess(walletId);
  // Díky Cascade se smažou i všechny související vklady
  await prisma.savingsGoal.delete({
    where: { id: goalId, walletId },
  });
  revalidatePath(`/${walletId}/sporeni`);
}

// --- VKLADY (CONTRIBUTIONS) ---

export async function createContribution(walletId: string, goalId: string, data: { amount: number; date?: Date }) {
  await requireWalletAccess(walletId);
  
  // Ověření, že cíl existuje v rámci dané peněženky
  const goal = await prisma.savingsGoal.findUnique({ where: { id: goalId, walletId } });
  if (!goal) throw new Error("Cíl nebyl nalezen.");

  await prisma.savingsContribution.create({
    data: {
      savingsGoalId: goalId,
      amount: data.amount,
      date: data.date || new Date(),
    },
  });
  revalidatePath(`/${walletId}/sporeni`);
}

export async function updateContribution(walletId: string, contributionId: string, data: { amount: number }) {
  await requireWalletAccess(walletId);
  
  // Bezpečnostní ověření (abychom neměnili cizí vklad, musíme jít přes relaci k peněžence)
  const contribution = await prisma.savingsContribution.findUnique({
    where: { id: contributionId },
    include: { savingsGoal: true }
  });

  if (!contribution || contribution.savingsGoal.walletId !== walletId) {
    throw new Error("Vklad nebyl nalezen nebo k němu nemáte přístup.");
  }

  await prisma.savingsContribution.update({
    where: { id: contributionId },
    data: { amount: data.amount },
  });
  revalidatePath(`/${walletId}/sporeni`);
}

export async function deleteContribution(walletId: string, contributionId: string) {
  await requireWalletAccess(walletId);

  const contribution = await prisma.savingsContribution.findUnique({
    where: { id: contributionId },
    include: { savingsGoal: true }
  });

  if (!contribution || contribution.savingsGoal.walletId !== walletId) {
    throw new Error("Vklad nebyl nalezen nebo k němu nemáte přístup.");
  }

  await prisma.savingsContribution.delete({
    where: { id: contributionId },
  });
  revalidatePath(`/${walletId}/sporeni`);
}