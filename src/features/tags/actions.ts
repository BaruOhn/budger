"use server";

import { removeTagFromImportRows } from "@/features/transactions/import/pending-rows";
import { ActionError, runAction } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { revalidateWallet } from "@/lib/revalidate";
import { lockWalletRow } from "@/lib/row-lock";

import type { TagInput } from "./types";
import { parseTagInput } from "./validation";

const NOT_FOUND_MESSAGE = "Štítek nebyl nalezen.";
const DUPLICATE_MESSAGE = "Štítek s tímto názvem už existuje.";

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
      await prisma.tag.create({ data: { ...data, walletId } });
    } catch (error) {
      // Dva souběžné požadavky mohou kontrolou výše projít oba.
      if (isUniqueConstraintError(error)) {
        throw new ActionError(DUPLICATE_MESSAGE);
      }

      throw error;
    }

    revalidateWallet(walletId);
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
      await prisma.tag.update({ where: { id: existing.id }, data });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ActionError(DUPLICATE_MESSAGE);
      }

      throw error;
    }

    revalidateWallet(walletId);
  });
}

/**
 * Smaže nepoužitý štítek, používaný archivuje.
 *
 * Archivovaný štítek zůstane u starých transakcí, ale nejde ho nově
 * přiřadit.
 */
export async function deleteTag(walletId: string, tagId: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    await runTransactionWithRetry(async (tx) => {
      /*
       * Souběžné přiřazení štítku k transakci počká, nebo se dokončí
       * dřív a započítá do použití. Jinak by smazání nepoužitého štítku
       * novou vazbu tiše odstranilo (kaskáda).
       */
      await lockWalletRow(tx, "tag", walletId, tagId);

      const existing = await tx.tag.findFirst({
        where: { id: tagId, walletId },
        select: {
          id: true,
          archivedAt: true,
          _count: { select: { transactions: true } },
        },
      });

      if (!existing) {
        throw new ActionError(NOT_FOUND_MESSAGE);
      }

      // Opakovaný požadavek (např. z druhého okna) už nic nemění.
      if (existing.archivedAt) {
        return;
      }

      /*
       * Řádky rozpracovaných importů do použití nepočítáme. Uživatel
       * při kontrole importu jen vybere jiné štítky.
       */
      await removeTagFromImportRows(tx, walletId, existing.id);

      if (existing._count.transactions === 0) {
        await tx.tag.delete({ where: { id: existing.id } });
        return;
      }

      await tx.tag.update({
        where: { id: existing.id },
        data: { archivedAt: new Date() },
      });
    });

    revalidateWallet(walletId);
  });
}

export async function restoreTag(walletId: string, tagId: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    await runTransactionWithRetry(async (tx) => {
      const existing = await tx.tag.findFirst({
        where: { id: tagId, walletId },
        select: { id: true, archivedAt: true },
      });

      if (!existing) {
        throw new ActionError(NOT_FOUND_MESSAGE);
      }

      // Opakovaný požadavek už nic nemění.
      if (!existing.archivedAt) {
        return;
      }

      await tx.tag.update({
        where: { id: existing.id },
        data: { archivedAt: null },
      });
    });

    revalidateWallet(walletId);
  });
}
