"use server";

import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { dateOnlyToUtcDate } from "@/lib/date-only";

import type { SaveTransactionInput } from "./types";

import { getAddTransactionFormOptions } from "./get-add-transaction-form-options";

import { parseCategoryTrendInput } from "./category-trend";

import { getCategoryTrend } from "./queries";

import { requireUsableCategories } from "@/features/categories/usable-categories";

import { requireUsableTags } from "@/features/tags/usable-tags";

import { withSavingsGoalBalanceCheck } from "@/features/savings/goal-movements";

import {
  getEligibleBudgetIds,
  syncTransactionBudgetExclusions,
} from "@/features/budgets/sync-transaction-budget-exclusions";

function validateAmount(amount: number): void {
  if (!isMoneyAmount(amount)) {
    throw new ActionError(
      "Částka transakce musí být kladné číslo s nejvýše dvěma desetinnými místy.",
    );
  }
}

function normalizeTagIds(tagIds: string[] | undefined): string[] {
  return Array.from(new Set(tagIds ?? []));
}

function revalidateTransactionViews(
  walletId: string,
  budgetIds: string[] = [],
): void {
  revalidatePath(`/${walletId}`);

  revalidatePath(`/${walletId}/transakce`);

  revalidatePath(`/${walletId}/rozpocty`);

  // Smazaná transakce mohla být vkladem nebo výběrem ze spoření.
  // „layout“ obnoví i detaily cílů pod /sporeni (rozhodnutí 23).
  revalidatePath(`/${walletId}/sporeni`, "layout");

  budgetIds.forEach((budgetId) => {
    revalidatePath(`/${walletId}/rozpocty/${budgetId}`);
  });
}

function validateTransactionInput(data: SaveTransactionInput) {
  validateAmount(data.amount);

  const tagIds = normalizeTagIds(data.tagIds);

  /*
   * Funkce zároveň validuje formát a existenci
   * kalendářního data.
   */
  const date = dateOnlyToUtcDate(data.date);

  return {
    amount: data.amount,
    type: data.type,
    categoryId: data.categoryId,
    date,
    note: data.note?.trim() || null,
    tagIds,

    excludedBudgetIds: Array.from(new Set(data.excludedBudgetIds ?? [])),
  };
}

export async function createTransaction(
  walletId: string,
  data: SaveTransactionInput,
) {
  return runAction(async () => {
    // Autor nového záznamu (NEW-8 S4).
    const { userId } = await requireWalletAccess(walletId);

    const validated = validateTransactionInput(data);

    const result = await prisma.$transaction(async (tx) => {
      await requireUsableCategories(tx, walletId, [
        { categoryId: validated.categoryId, type: validated.type },
      ]);

      await requireUsableTags(tx, walletId, validated.tagIds);

      const transaction = await tx.transaction.create({
        data: {
          createdById: userId,

          amount: validated.amount,

          type: validated.type,

          date: validated.date,

          note: validated.note,

          walletId,

          categoryId: validated.categoryId,

          tags:
            validated.tagIds.length > 0
              ? { connect: validated.tagIds.map((id) => ({ id })) }
              : undefined,
        },
      });

      const syncResult = await syncTransactionBudgetExclusions(tx, {
        walletId,
        transaction,

        excludedBudgetIds: validated.excludedBudgetIds,
      });

      return {
        transaction,

        affectedBudgetIds: syncResult.eligibleBudgetIds,
      };
    });

    revalidateTransactionViews(walletId, result.affectedBudgetIds);
  });
}

export async function updateTransaction(
  walletId: string,
  transactionId: string,
  data: SaveTransactionInput,
) {
  return runAction(async () => {
    // Kdo záznam upravuje – karta novinek (NEW-8 S5).
    const { userId } = await requireWalletAccess(walletId);

    const validated = validateTransactionInput(data);

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findFirst({
        where: { id: transactionId, walletId },
        select: {
          id: true,
          walletId: true,
          type: true,
          date: true,
          categoryId: true,
          savingsGoalId: true,

          tags: { select: { id: true } },
        },
      });

      if (!existing) {
        throw new ActionError("Transakce nebyla nalezena.");
      }

      // Vklad a výběr nemají kategorii a upravují se na stránce Spoření.
      if (existing.savingsGoalId !== null || existing.categoryId === null) {
        throw new ActionError(
          "Vklad nebo výběr ze spoření uprav na stránce Spoření.",
        );
      }

      // Archivovanou kategorii a štítky smí transakce jen ponechat.
      await requireUsableCategories(
        tx,
        walletId,
        [{ categoryId: validated.categoryId, type: validated.type }],
        { allowArchived: new Set([existing.categoryId]) },
      );

      await requireUsableTags(tx, walletId, validated.tagIds, {
        allowArchived: new Set(existing.tags.map((tag) => tag.id)),
      });

      const oldEligibleBudgetIds = await getEligibleBudgetIds(tx, {
        walletId,
        transaction: existing,
      });

      const transaction = await tx.transaction.update({
        where: { id: transactionId },
        data: {
          // Poslední úprava (NEW-8 S5); autor se nemění.
          lastEditedById: userId,
          lastEditedAt: new Date(),

          amount: validated.amount,

          type: validated.type,

          categoryId: validated.categoryId,

          note: validated.note,

          date: validated.date,

          tags: { set: validated.tagIds.map((id) => ({ id })) },
        },
      });

      const syncResult = await syncTransactionBudgetExclusions(tx, {
        walletId,
        transaction,

        excludedBudgetIds: validated.excludedBudgetIds,
      });

      return {
        transaction,

        affectedBudgetIds: Array.from(
          new Set([...oldEligibleBudgetIds, ...syncResult.eligibleBudgetIds]),
        ),
      };
    });

    revalidateTransactionViews(walletId, result.affectedBudgetIds);
  });
}

export async function deleteTransaction(
  walletId: string,
  transactionId: string,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const affectedBudgetIds = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findFirst({
        where: { id: transactionId, walletId },
        select: {
          id: true,
          walletId: true,
          type: true,
          date: true,
          categoryId: true,
          savingsGoalId: true,
          savingsGoal: { select: { deletedAt: true } },
        },
      });

      if (!transaction) {
        throw new ActionError("Transakce nebyla nalezena.");
      }

      // Pohyby smazaného cíle (SAV-3) zůstávají jen v historii.
      if (transaction.savingsGoal?.deletedAt) {
        throw new ActionError(
          "Vklad nebo výběr smazaného cíle zůstává jen v historii a nejde smazat.",
        );
      }

      // Vklad nebo výběr: smazání nesmí cíli nechat záporný zůstatek.
      if (transaction.savingsGoalId !== null) {
        await withSavingsGoalBalanceCheck(
          tx,
          walletId,
          transaction.savingsGoalId,
          () => tx.transaction.delete({ where: { id: transaction.id } }),
        );

        return [];
      }

      const budgetIds = await getEligibleBudgetIds(tx, {
        walletId,
        transaction,
      });

      await tx.transaction.delete({ where: { id: transaction.id } });

      return budgetIds;
    });

    revalidateTransactionViews(walletId, affectedBudgetIds);
  });
}

/**
 * Možnosti formuláře nové transakce (kategorie, štítky, rozpočty).
 * Přehled je načte až při otevření formuláře, ne při každém
 * zobrazení stránky (BE-P5).
 */
export async function loadAddTransactionFormOptions(walletId: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    return getAddTransactionFormOptions(walletId);
  });
}

/**
 * Součty vybraných kategorií po měsících pro graf na stránce
 * Transakce. Načítají se až při výběru kategorie, protože závisí
 * na výběru kategorií a štítků (rozhodnuto 30. 11. 2026).
 */
export async function loadCategoryTrend(walletId: string, input: unknown) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const parsedInput = parseCategoryTrendInput(input);

    if (!parsedInput) {
      throw new ActionError("Neplatný výběr kategorií pro graf.");
    }

    return getCategoryTrend(walletId, parsedInput);
  });
}
