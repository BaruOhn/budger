import type { Prisma } from "@prisma/client";

import {
  isCategoryIconId,
  parseCategoryIconId,
} from "@/features/categories/category-icon-preset";
import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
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
  CategorySelectOption,
  RecurringDeposit,
  RecurringDepositGoalOption,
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

// Neznámou ikonu nahradíme ikonou spoření jako na stránce Spoření.
function toGoalIcon(icon: string) {
  return isCategoryIconId(icon) ? icon : "savings";
}

export async function getRecurringPageData(
  walletId: string,
): Promise<RecurringPageData> {
  await requireWalletAccess(walletId);

  const isShared = await isWalletShared(walletId);

  const [itemsDb, categoriesDb, tagsDb] = await Promise.all([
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
    prisma.category.findMany({
      where: { walletId, archivedAt: null },
      select: { id: true, name: true, type: true, icon: true, color: true },
    }),
    // Archivovaný štítek ukážeme ve výběru jen u plánu, který ho už má.
    prisma.tag.findMany({
      where: { walletId },
      select: { id: true, name: true, color: true, archivedAt: true },
    }),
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

  const categories: CategorySelectOption[] = sortByCzechName(
    categoriesDb,
    (category) => category.name,
  ).map((category) => {
    const type = parseTransactionType(category.type);

    return {
      id: category.id,
      name: category.name,
      type,
      icon: parseCategoryIconId(category.icon, type),
      color: category.color,
    };
  });

  const tags = sortByCzechName(tagsDb, (tag) => tag.name).map((tag) => ({
    id: tag.id,
    label: tag.name,
    color: tag.color,
    archived: tag.archivedAt !== null,
  }));

  return { items, categories, tags };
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

  const [plansDb, goalsDb] = await Promise.all([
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
    // Cíle v pořadí, v jakém je ukazuje stránka Spoření.
    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, icon: true, color: true },
    }),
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
        goalIcon: toGoalIcon(plan.savingsGoal.icon),
        goalColor: plan.savingsGoal.color,
      },
    ];
  });

  const goals: RecurringDepositGoalOption[] = goalsDb.map((goal) => ({
    id: goal.id,
    name: goal.name,
    icon: toGoalIcon(goal.icon),
    color: goal.color,
  }));

  return { items, goals };
}
