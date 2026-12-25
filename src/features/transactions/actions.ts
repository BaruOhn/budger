"use server";

import { revalidatePath } from "next/cache";

import {
  getEligibleBudgetIds,
  syncTransactionBudgetExclusions,
} from "@/features/budgets/sync-transaction-budget-exclusions";
import { requireUsableCategories } from "@/features/categories/usable-categories";
import { withSavingsGoalBalanceCheck } from "@/features/savings/goal-movements";
import { requireUsableTags } from "@/features/tags/usable-tags";
import { ActionError, runAction } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

import { parseCategoryTrendInput } from "./category-trend";
import { getAddTransactionFormOptions } from "./get-add-transaction-form-options";
import { getCategoryTrend } from "./queries";
import type { SaveTransactionInput } from "./types";
import { parseTransactionInput } from "./validation";

const NOT_FOUND_MESSAGE = "Transakce nebyla nalezena.";

function revalidateTransactionViews(
  walletId: string,
  budgetIds: string[] = [],
): void {
  revalidatePath(`/${walletId}`);
  revalidatePath(`/${walletId}/transakce`);
  revalidatePath(`/${walletId}/rozpocty`);

  // Transakce mohla být vkladem nebo výběrem; `layout` obnoví i detaily cílů.
  revalidatePath(`/${walletId}/sporeni`, "layout");

  for (const budgetId of budgetIds) {
    revalidatePath(`/${walletId}/rozpocty/${budgetId}`);
  }
}

export async function createTransaction(
  walletId: string,
  input: SaveTransactionInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const data = parseTransactionInput(input);

    const affectedBudgetIds = await prisma.$transaction(async (tx) => {
      await requireUsableCategories(tx, walletId, [
        { categoryId: data.categoryId, type: data.type },
      ]);
      await requireUsableTags(tx, walletId, data.tagIds);

      const transaction = await tx.transaction.create({
        data: {
          createdById: userId,
          walletId,
          amount: data.amount,
          type: data.type,
          date: data.date,
          note: data.note,
          categoryId: data.categoryId,
          tags:
            data.tagIds.length > 0
              ? { connect: data.tagIds.map((id) => ({ id })) }
              : undefined,
        },
      });

      const { eligibleBudgetIds } = await syncTransactionBudgetExclusions(tx, {
        walletId,
        transaction,
        excludedBudgetIds: data.excludedBudgetIds,
      });

      return eligibleBudgetIds;
    });

    revalidateTransactionViews(walletId, affectedBudgetIds);
  });
}

export async function updateTransaction(
  walletId: string,
  transactionId: string,
  input: SaveTransactionInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const data = parseTransactionInput(input);

    const affectedBudgetIds = await prisma.$transaction(async (tx) => {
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
        throw new ActionError(NOT_FOUND_MESSAGE);
      }

      // Vklad a výběr mění zůstatek cíle, proto mají vlastní okno na Spoření.
      if (existing.savingsGoalId !== null || existing.categoryId === null) {
        throw new ActionError(
          "Vklad nebo výběr ze spoření uprav na stránce Spoření.",
        );
      }

      // Archivovanou kategorii a štítky smí transakce jen ponechat.
      await requireUsableCategories(
        tx,
        walletId,
        [{ categoryId: data.categoryId, type: data.type }],
        { allowArchived: new Set([existing.categoryId]) },
      );
      await requireUsableTags(tx, walletId, data.tagIds, {
        allowArchived: new Set(existing.tags.map((tag) => tag.id)),
      });

      // Změna data nebo kategorie může transakci přesunout do jiných rozpočtů.
      const oldEligibleBudgetIds = await getEligibleBudgetIds(tx, {
        walletId,
        transaction: existing,
      });

      const transaction = await tx.transaction.update({
        where: { id: transactionId },
        data: {
          // Autora necháváme, karta novinek ukazuje i poslední úpravu.
          lastEditedById: userId,
          lastEditedAt: new Date(),
          amount: data.amount,
          type: data.type,
          categoryId: data.categoryId,
          note: data.note,
          date: data.date,
          tags: { set: data.tagIds.map((id) => ({ id })) },
        },
      });

      const { eligibleBudgetIds } = await syncTransactionBudgetExclusions(tx, {
        walletId,
        transaction,
        excludedBudgetIds: data.excludedBudgetIds,
      });

      return [...new Set([...oldEligibleBudgetIds, ...eligibleBudgetIds])];
    });

    revalidateTransactionViews(walletId, affectedBudgetIds);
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
        throw new ActionError(NOT_FOUND_MESSAGE);
      }

      // Pohyby smazaného cíle zůstávají v historii, aby seděly minulé měsíce.
      if (transaction.savingsGoal?.deletedAt) {
        throw new ActionError(
          "Vklad nebo výběr smazaného cíle zůstává jen v historii a nejde smazat.",
        );
      }

      // Smazání vkladu nebo výběru nesmí cíli nechat záporný zůstatek.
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
 * Načte kategorie, štítky a rozpočty pro okno nové transakce.
 *
 * Přehled je načítá až při otevření okna, aby je nemusel posílat při
 * každém zobrazení stránky.
 */
export async function loadAddTransactionFormOptions(walletId: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    return getAddTransactionFormOptions(walletId);
  });
}

/**
 * Načte součty vybraných kategorií po měsících pro graf na stránce
 * Transakce.
 *
 * Načítáme je až po výběru, protože závisí na vybraných kategoriích
 * a štítcích.
 *
 * @throws {ActionError} když výběr není platný.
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
