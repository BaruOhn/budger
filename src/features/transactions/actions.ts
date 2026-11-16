"use server";

import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { dateOnlyToUtcDate } from "@/lib/dateOnly";

import type { SaveTransactionInput, TransactionType } from "./types";

import type { Prisma } from "@prisma/client";

import {
  getEligibleBudgetIds,
  syncTransactionBudgetExclusions,
} from "@/features/budgets/syncTransactionBudgetExclusions";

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

  budgetIds.forEach((budgetId) => {
    revalidatePath(`/${walletId}/rozpocty/${budgetId}`);
  });
}

type CategoryLookupClient = Pick<Prisma.TransactionClient, "category">;

async function requireValidCategory(
  db: CategoryLookupClient,
  walletId: string,
  categoryId: string,
  type: TransactionType,
  allowedArchivedCategoryId?: string,
): Promise<void> {
  const mayKeepArchivedCategory = categoryId === allowedArchivedCategoryId;

  const category = await db.category.findFirst({
    where: {
      id: categoryId,

      walletId,

      type,

      /*
       * Archivovanou kategorii lze ponechat
       * pouze tehdy, když jde o původní
       * kategorii editované transakce.
       */
      ...(mayKeepArchivedCategory ? {} : { archivedAt: null }),
    },

    select: { id: true },
  });

  if (!category) {
    throw new ActionError(
      "Vybraná kategorie neexistuje, je archivovaná nebo neodpovídá typu transakce.",
    );
  }
}

type TagLookupClient = Pick<Prisma.TransactionClient, "tag">;

async function requireValidTags(
  db: TagLookupClient,
  walletId: string,
  tagIds: string[],
  allowedArchivedTagIds: ReadonlySet<string> = new Set<string>(),
): Promise<void> {
  if (tagIds.length === 0) {
    return;
  }

  const tags = await db.tag.findMany({
    where: {
      walletId,

      id: { in: tagIds },
    },

    select: { id: true, archivedAt: true },
  });

  if (tags.length !== tagIds.length) {
    throw new ActionError(
      "Jeden nebo více vybraných štítků neexistuje nebo nepatří do této peněženky.",
    );
  }

  const containsInvalidArchivedTag = tags.some(
    (tag) => tag.archivedAt !== null && !allowedArchivedTagIds.has(tag.id),
  );

  if (containsInvalidArchivedTag) {
    throw new ActionError(
      "Archivovaný štítek nelze nově přiřadit k transakci.",
    );
  }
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
    await requireWalletAccess(walletId);

    const validated = validateTransactionInput(data);

    const result = await prisma.$transaction(async (tx) => {
      await requireValidCategory(
        tx,
        walletId,
        validated.categoryId,
        validated.type,
      );

      await requireValidTags(tx, walletId, validated.tagIds);

      const transaction = await tx.transaction.create({
        data: {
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

    return result.transaction;
  });
}

export async function updateTransaction(
  walletId: string,
  transactionId: string,
  data: SaveTransactionInput,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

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

          tags: { select: { id: true } },
        },
      });

      if (!existing) {
        throw new ActionError("Transakce nebyla nalezena.");
      }

      await requireValidCategory(
        tx,
        walletId,
        validated.categoryId,
        validated.type,
        existing.categoryId,
      );

      const existingTagIds = new Set(existing.tags.map((tag) => tag.id));

      await requireValidTags(tx, walletId, validated.tagIds, existingTagIds);

      const oldEligibleBudgetIds = await getEligibleBudgetIds(tx, {
        walletId,
        transaction: existing,
      });

      const transaction = await tx.transaction.update({
        where: { id: transactionId },
        data: {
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

    return result.transaction;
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
        },
      });

      if (!transaction) {
        throw new ActionError("Transakce nebyla nalezena.");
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
