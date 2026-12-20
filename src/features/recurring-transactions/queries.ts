import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import { hasCategory, parseTransactionType } from "@/lib/transaction-type";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import {
  isCategoryIconId,
  parseCategoryIconId,
} from "@/features/categories/category-icon-preset";

import { utcDateToDateOnly } from "@/lib/date-only";

import { parseRecurrenceFrequency } from "./recurrence";

import type {
  CategorySelectOption,
  RecurringDeposit,
  RecurringDepositGoalOption,
  RecurringDepositsPageData,
  RecurringPageData,
  RecurringTransaction,
  RecurringTransactionStatus,
} from "./types";

function parseRecurringTransactionStatus(
  value: string,
): RecurringTransactionStatus {
  if (value === "ACTIVE" || value === "PAUSED") {
    return value;
  }

  throw new Error(`Neplatný stav opakované transakce: ${value}`);
}

export async function getRecurringPageData(
  walletId: string,
): Promise<RecurringPageData> {
  await requireWalletAccess(walletId);

  const isShared = await isWalletShared(walletId);

  const [itemsDb, categoriesDb, tagsDb] = await Promise.all([
    // Jen příjmy a výdaje; pravidelné vklady jsou ve Spoření (SAV-6).
    prisma.recurringTransaction.findMany({
      where: { walletId, savingsGoalId: null },

      orderBy: [{ status: "asc" }, { nextDate: "asc" }, { name: "asc" }],

      select: {
        id: true,
        name: true,
        amount: true,
        type: true,
        frequency: true,
        status: true,

        anchorDate: true,
        nextDate: true,
        endsAt: true,

        categoryId: true,

        category: { select: { name: true, icon: true, color: true } },

        tags: { select: { id: true } },

        createdBy: RECORD_AUTHOR_SELECT,
      },
    }),

    prisma.category.findMany({
      where: { walletId, archivedAt: null },

      orderBy: { name: "asc" },

      select: { id: true, name: true, type: true, icon: true, color: true },
    }),

    // Všechny štítky; archivované se ve výběru ukážou jen u plánu, který je má.
    prisma.tag.findMany({
      where: { walletId },

      orderBy: { name: "asc" },

      select: { id: true, name: true, color: true, archivedAt: true },
    }),
  ]);

  // Filtr jen potvrdí TypeScriptu kategorii (příjem a výdaj ji mají vždy).
  const items: RecurringTransaction[] = itemsDb
    .filter(hasCategory)
    .map((item) => {
      const type = parseTransactionType(item.type);

      return {
        id: item.id,

        label: item.name,

        amount: toNumber(item.amount),

        type,

        frequency: parseRecurrenceFrequency(item.frequency),

        status: parseRecurringTransactionStatus(item.status),

        categoryId: item.categoryId,

        categoryName: item.category.name,

        categoryIcon: parseCategoryIconId(item.category.icon, type),

        categoryColor: item.category.color,

        tagIds: item.tags.map((tag) => tag.id),

        anchorDate: utcDateToDateOnly(item.anchorDate),

        nextDate: utcDateToDateOnly(item.nextDate),

        endsAt: item.endsAt ? utcDateToDateOnly(item.endsAt) : null,

        author: toRecordAuthor(item.createdBy, isShared),
      };
    });

  const categories: CategorySelectOption[] = categoriesDb.map((category) => {
    const type = parseTransactionType(category.type);

    return {
      id: category.id,

      name: category.name,

      type,

      icon: parseCategoryIconId(category.icon, type),

      color: category.color,
    };
  });

  const tags = tagsDb.map((tag) => ({
    id: tag.id,
    label: tag.name,
    color: tag.color,
    archived: tag.archivedAt !== null,
  }));

  return { items, categories, tags };
}

/**
 * Pravidelné vklady do cílů spoření (SAV-6) pro záložku Pravidelné
 * vklady ve Spoření, a cíle pro výběr v okně (smazané ne).
 */
export async function getRecurringDepositsPageData(
  walletId: string,
): Promise<RecurringDepositsPageData> {
  await requireWalletAccess(walletId);

  const isShared = await isWalletShared(walletId);

  const [plansDb, goalsDb] = await Promise.all([
    prisma.recurringTransaction.findMany({
      where: { walletId, savingsGoal: { deletedAt: null } },

      orderBy: [{ status: "asc" }, { nextDate: "asc" }],

      select: {
        id: true,
        amount: true,
        frequency: true,
        status: true,
        anchorDate: true,
        nextDate: true,
        endsAt: true,

        savingsGoal: {
          select: { id: true, name: true, icon: true, color: true },
        },

        createdBy: RECORD_AUTHOR_SELECT,
      },
    }),

    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },

      orderBy: { createdAt: "asc" },

      select: { id: true, name: true, icon: true, color: true },
    }),
  ]);

  const items: RecurringDeposit[] = plansDb.flatMap((plan) => {
    // Dotaz vrací jen plány s cílem; podmínka je pro TypeScript.
    if (!plan.savingsGoal) {
      return [];
    }

    return [
      {
        id: plan.id,
        amount: toNumber(plan.amount),
        frequency: parseRecurrenceFrequency(plan.frequency),
        status: parseRecurringTransactionStatus(plan.status),

        goalId: plan.savingsGoal.id,
        goalName: plan.savingsGoal.name,
        // Neznámá ikona se nahradí ikonou spoření jako na stránce Spoření.
        goalIcon: isCategoryIconId(plan.savingsGoal.icon)
          ? plan.savingsGoal.icon
          : "savings",
        goalColor: plan.savingsGoal.color,

        anchorDate: utcDateToDateOnly(plan.anchorDate),
        nextDate: utcDateToDateOnly(plan.nextDate),
        endsAt: plan.endsAt ? utcDateToDateOnly(plan.endsAt) : null,

        author: toRecordAuthor(plan.createdBy, isShared),
      },
    ];
  });

  const goals: RecurringDepositGoalOption[] = goalsDb.map((goal) => ({
    id: goal.id,
    name: goal.name,
    icon: isCategoryIconId(goal.icon) ? goal.icon : "savings",
    color: goal.color,
  }));

  return { items, goals };
}
