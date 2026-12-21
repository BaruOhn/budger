"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";

import { removeTagFromImportRows } from "@/features/transactions/import/pending-rows";
import { ActionError, runAction, type ActionResult } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { lockWalletRow } from "@/lib/row-lock";

import type { DeleteTagResult, TagInput, TagUsageSummary } from "./types";
import { parseTagInput } from "./validation";

const NOT_FOUND_MESSAGE = "Štítek nebyl nalezen.";
const DUPLICATE_MESSAGE = "Štítek s tímto názvem už existuje.";

// Štítky se ukazují ve výběrech a filtrech na všech těchto stránkách.
function revalidateTagViews(walletId: string): void {
  revalidatePath(`/${walletId}`);
  revalidatePath(`/${walletId}/nastaveni/stitky`);
  revalidatePath(`/${walletId}/transakce`);
  revalidatePath(`/${walletId}/transakce/import`);
}

async function getTagUsage(
  tx: Prisma.TransactionClient,
  walletId: string,
  tagId: string,
) {
  const tag = await tx.tag.findFirst({
    where: { id: tagId, walletId },
    select: {
      id: true,
      archivedAt: true,
      _count: { select: { transactions: true } },
    },
  });

  if (!tag) {
    throw new ActionError(NOT_FOUND_MESSAGE);
  }

  // Rozpracované importy nepočítáme, při smazání se štítek z nich odebere.
  const usage: TagUsageSummary = {
    transactions: tag._count.transactions,
    total: tag._count.transactions,
  };

  return { tag, usage };
}

/*
 * Kontrolou před zápisem rozlišíme archivovaný štítek, unikátní index
 * by hlásil jen obecnou shodu názvu.
 */
async function assertTagNameFree(
  walletId: string,
  name: string,
  exceptTagId?: string,
): Promise<void> {
  const duplicate = await prisma.tag.findFirst({
    where: {
      walletId,
      name,
      ...(exceptTagId ? { NOT: { id: exceptTagId } } : {}),
    },
    select: { archivedAt: true },
  });

  if (duplicate) {
    throw new ActionError(
      duplicate.archivedAt
        ? "Štítek s tímto názvem je archivovaný. Obnov ho, nebo zvol jiný název."
        : DUPLICATE_MESSAGE,
    );
  }
}

export async function createTag(walletId: string, input: TagInput) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const data = parseTagInput(input);

    await assertTagNameFree(walletId, data.name);

    try {
      const tag = await prisma.tag.create({ data: { ...data, walletId } });

      revalidateTagViews(walletId);

      return tag;
    } catch (error) {
      // Dva souběžné požadavky mohou kontrolou výše projít oba.
      if (isUniqueConstraintError(error)) {
        throw new ActionError(DUPLICATE_MESSAGE);
      }

      throw error;
    }
  });
}

export async function updateTag(
  walletId: string,
  tagId: string,
  input: TagInput,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const data = parseTagInput(input);

    const existing = await prisma.tag.findFirst({
      where: { id: tagId, walletId },
      select: { id: true, archivedAt: true },
    });

    if (!existing) {
      throw new ActionError(NOT_FOUND_MESSAGE);
    }

    if (existing.archivedAt) {
      throw new ActionError("Archivovaný štítek nejdřív obnov.");
    }

    await assertTagNameFree(walletId, data.name, existing.id);

    try {
      const tag = await prisma.tag.update({ where: { id: existing.id }, data });

      revalidateTagViews(walletId);

      return tag;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ActionError(DUPLICATE_MESSAGE);
      }

      throw error;
    }
  });
}

/**
 * Smaže nepoužitý štítek, používaný archivuje.
 *
 * Archivovaný štítek zůstane u starých transakcí, ale nejde ho nově
 * přiřadit.
 */
export async function deleteTag(
  walletId: string,
  tagId: string,
): Promise<ActionResult<DeleteTagResult>> {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const result = await runTransactionWithRetry(async (tx) => {
      /*
       * Souběžné přiřazení štítku k transakci počká, nebo se dokončí
       * dřív a započítá do použití. Jinak by smazání nepoužitého štítku
       * novou vazbu tiše odstranilo (kaskáda).
       */
      await lockWalletRow(tx, "tag", walletId, tagId);

      const { tag, usage } = await getTagUsage(tx, walletId, tagId);

      // Opakovaný požadavek (např. z druhého okna) už nic nemění.
      if (tag.archivedAt) {
        return { mode: "archived" as const, usage };
      }

      // Uživatel při kontrole importu jen vybere jiné štítky.
      await removeTagFromImportRows(tx, walletId, tag.id);

      if (usage.total === 0) {
        await tx.tag.delete({ where: { id: tag.id } });

        return { mode: "deleted" as const, usage };
      }

      await tx.tag.update({
        where: { id: tag.id },
        data: { archivedAt: new Date() },
      });

      return { mode: "archived" as const, usage };
    });

    revalidateTagViews(walletId);

    return result;
  });
}

export async function restoreTag(walletId: string, tagId: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const tag = await runTransactionWithRetry(async (tx) => {
      const existing = await tx.tag.findFirst({
        where: { id: tagId, walletId },
      });

      if (!existing) {
        throw new ActionError(NOT_FOUND_MESSAGE);
      }

      // Opakovaný požadavek už nic nemění.
      if (!existing.archivedAt) {
        return existing;
      }

      return tx.tag.update({
        where: { id: existing.id },
        data: { archivedAt: null },
      });
    });

    revalidateTagViews(walletId);

    return tag;
  });
}
