"use server";

import { syncTransactionBudgetExclusions } from "@/features/budgets/sync-transaction-budget-exclusions";
import { requireUsableCategories } from "@/features/categories/usable-categories";
import { withSavingsGoalBalanceCheck } from "@/features/savings/goal-movements";
import { requireUsableTags } from "@/features/tags/usable-tags";
import { ActionError, runAction } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { revalidateWallet } from "@/lib/revalidate";

import { parseCategoryTrendInput } from "./category-trend";
import { getAddTransactionFormOptions } from "./get-add-transaction-form-options";
import { getCategoryTrend } from "./queries";
import type { SaveTransactionInput } from "./types";
import { parseTransactionInput } from "./validation";

const NOT_FOUND_MESSAGE = "Transakce nebyla nalezena.";

export async function createTransaction(
  walletId: string,
  input: SaveTransactionInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const data = parseTransactionInput(input);

    await prisma.$transaction(async (tx) => {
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

      await syncTransactionBudgetExclusions(tx, {
        walletId,
        transaction,
        excludedBudgetIds: data.excludedBudgetIds,
      });
    });

    revalidateWallet(walletId);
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

    await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findFirst({
        where: { id: transactionId, walletId },
        select: {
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

      await syncTransactionBudgetExclusions(tx, {
        walletId,
        transaction,
        excludedBudgetIds: data.excludedBudgetIds,
      });
    });

    revalidateWallet(walletId);
  });
}

export async function deleteTransaction(
  walletId: string,
  transactionId: string,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findFirst({
        where: { id: transactionId, walletId },
        select: {
          id: true,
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

        return;
      }

      await tx.transaction.delete({ where: { id: transaction.id } });
    });

    revalidateWallet(walletId);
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
