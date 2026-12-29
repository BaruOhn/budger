import type { Prisma } from "@prisma/client";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { getCategoryOptions } from "@/features/categories/queries";
import { getSavingsGoalOptions } from "@/features/savings/queries";
import { parseGoalIconId } from "@/features/savings/savings-display";
import { getTagOptions } from "@/features/tags/queries";
import { requireWalletAccess } from "@/lib/auth-utils";
import { utcDateToDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import { hasCategory, parseTransactionType } from "@/lib/transaction-type";

import { parseRecurrenceFrequency } from "./recurrence";
import type {
  RecurringDeposit,
  RecurringDepositsPageData,
  RecurringPageData,
  RecurringPlan,
  RecurringTransaction,
  RecurringTransactionStatus,
} from "./types";

const PLAN_SELECT = {
  id: true,
  amount: true,
  frequency: true,
  status: true,
  anchorDate: true,
  nextDate: true,
  endsAt: true,
  createdBy: RECORD_AUTHOR_SELECT,
} satisfies Prisma.RecurringTransactionSelect;

/*
 * Aktivní plány nahoře, v každé skupině podle nejbližšího termínu.
 * Plány se stejným termínem řadíme podle založení, aby neměnily pořadí.
 */
const PLAN_ORDER = [
  { status: "asc" },
  { nextDate: "asc" },
  { createdAt: "asc" },
] satisfies Prisma.RecurringTransactionOrderByWithRelationInput[];

function parseRecurringTransactionStatus(
  value: string,
): RecurringTransactionStatus {
  if (value === "ACTIVE" || value === "PAUSED") {
    return value;
  }

  throw new Error(`Neplatný stav opakované transakce: ${value}`);
}

function toRecurringPlan(
  plan: Prisma.RecurringTransactionGetPayload<{ select: typeof PLAN_SELECT }>,
  isShared: boolean,
): RecurringPlan {
  return {
    id: plan.id,
    amount: toNumber(plan.amount),
    frequency: parseRecurrenceFrequency(plan.frequency),
    status: parseRecurringTransactionStatus(plan.status),
    anchorDate: utcDateToDateOnly(plan.anchorDate),
    nextDate: utcDateToDateOnly(plan.nextDate),
    endsAt: plan.endsAt ? utcDateToDateOnly(plan.endsAt) : null,
    author: toRecordAuthor(plan.createdBy, isShared),
  };
}

export async function getRecurringPageData(
  walletId: string,
): Promise<RecurringPageData> {
  await requireWalletAccess(walletId);

  const isShared = await isWalletShared(walletId);

  const [itemsDb, categories, tags] = await Promise.all([
    // Pravidelné vklady patří na stránku Spoření.
    prisma.recurringTransaction.findMany({
      where: { walletId, savingsGoalId: null },
      orderBy: PLAN_ORDER,
      select: {
        ...PLAN_SELECT,
        name: true,
        type: true,
        categoryId: true,
        category: { select: { name: true, icon: true, color: true } },
        tags: { select: { id: true } },
      },
    }),
    getCategoryOptions(walletId),
    getTagOptions(walletId),
  ]);

  // Filtr jen potvrdí TypeScriptu kategorii, příjem a výdaj ji mají vždy.
  const items: RecurringTransaction[] = itemsDb
    .filter(hasCategory)
    .map((item) => {
      const type = parseTransactionType(item.type);

      return {
        ...toRecurringPlan(item, isShared),
        label: item.name,
        type,
        categoryId: item.categoryId,
        categoryName: item.category.name,
        categoryIcon: parseCategoryIconId(item.category.icon, type),
        categoryColor: item.category.color,
        tagIds: item.tags.map((tag) => tag.id),
      };
    });

  return {
    items,
    categories: categories.filter((category) => !category.archived),
    tags,
  };
}

/**
 * Vrátí pravidelné vklady do cílů spoření a cíle pro výběr v okně vkladu.
 * Vklady smazaných cílů vynecháme.
 */
export async function getRecurringDepositsPageData(
  walletId: string,
): Promise<RecurringDepositsPageData> {
  await requireWalletAccess(walletId);

  const isShared = await isWalletShared(walletId);

  const [plansDb, goals] = await Promise.all([
    prisma.recurringTransaction.findMany({
      where: { walletId, savingsGoal: { deletedAt: null } },
      orderBy: PLAN_ORDER,
      select: {
        ...PLAN_SELECT,
        savingsGoal: {
          select: { id: true, name: true, icon: true, color: true },
        },
      },
    }),
    getSavingsGoalOptions(walletId),
  ]);

  const items: RecurringDeposit[] = plansDb.flatMap((plan) => {
    // Dotaz vrací jen plány s cílem, podmínka je pro TypeScript.
    if (!plan.savingsGoal) {
      return [];
    }

    return [
      {
        ...toRecurringPlan(plan, isShared),
        goalId: plan.savingsGoal.id,
        goalName: plan.savingsGoal.name,
        goalIcon: parseGoalIconId(plan.savingsGoal.icon),
        goalColor: plan.savingsGoal.color,
      },
    ];
  });

  return { items, goals };
}
