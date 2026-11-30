"use server";

import { ActionError, runAction, type ActionResult } from "@/lib/action-result";

import type { Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { isUniqueConstraintError } from "@/lib/prisma-errors";

import { runTransactionWithRetry } from "@/lib/prisma-transaction";

import { lockWalletRow } from "@/lib/row-lock";

import { requireWalletAccess } from "@/lib/auth-utils";

import type { DeleteTagResult, TagUsageSummary } from "./types";

import { MAX_TAG_NAME_LENGTH } from "./constants";

import { parsePaletteColor } from "@/lib/defaultColors";

import { removeTagFromImportRows } from "@/features/transactions/import/pendingRows";

interface TagInput {
  name: string;
  color: string;
}

function normalizeTagInput(data: TagInput): TagInput {
  const name = data.name.trim();

  if (!name) {
    throw new ActionError("Název štítku je povinný.");
  }

  if (name.length > MAX_TAG_NAME_LENGTH) {
    throw new ActionError(
      `Název štítku může mít maximálně ${MAX_TAG_NAME_LENGTH} znaků.`,
    );
  }

  return { name, color: parsePaletteColor(data.color) };
}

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
    where: {
      id: tagId,

      walletId,
    },

    select: {
      id: true,

      archivedAt: true,

      _count: { select: { transactions: true } },
    },
  });

  if (!tag) {
    throw new ActionError("Štítek nebyl nalezen.");
  }

  // Rozpracované importy se nepočítají (viz removeTagFromImportRows).
  const usage: TagUsageSummary = {
    transactions: tag._count.transactions,

    total: tag._count.transactions,
  };

  return { tag, usage };
}

export async function createTag(walletId: string, data: TagInput) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const normalized = normalizeTagInput(data);

    const existing = await prisma.tag.findFirst({
      where: {
        walletId,

        name: normalized.name,
      },

      select: { archivedAt: true },
    });

    if (existing) {
      if (existing.archivedAt) {
        throw new ActionError(
          "Štítek s tímto názvem je archivovaný. Obnovte jej místo vytváření nového.",
        );
      }

      throw new ActionError("Štítek s tímto názvem už existuje.");
    }

    try {
      const tag = await prisma.tag.create({
        data: {
          name: normalized.name,

          color: normalized.color,

          walletId,
        },
      });

      revalidateTagViews(walletId);

      return tag;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ActionError("Štítek s tímto názvem už existuje.");
      }

      throw error;
    }
  });
}

export async function updateTag(
  walletId: string,
  tagId: string,
  data: TagInput,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const normalized = normalizeTagInput(data);

    const existing = await prisma.tag.findFirst({
      where: {
        id: tagId,

        walletId,
      },

      select: {
        id: true,

        archivedAt: true,
      },
    });

    if (!existing) {
      throw new ActionError("Štítek nebyl nalezen.");
    }

    if (existing.archivedAt) {
      throw new ActionError("Archivovaný štítek nejprve obnovte.");
    }

    try {
      const tag = await prisma.tag.update({
        where: { id: existing.id },

        data: {
          name: normalized.name,

          color: normalized.color,
        },
      });

      revalidateTagViews(walletId);

      return tag;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ActionError("Štítek s tímto názvem už existuje.");
      }

      throw error;
    }
  });
}

export async function deleteTag(
  walletId: string,
  tagId: string,
): Promise<ActionResult<DeleteTagResult>> {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const result = await runTransactionWithRetry(async (tx) => {
      /*
       * Zámek: souběžné přiřazení štítku k transakci počká, nebo
       * se naopak dokončí dřív a započítá se do použití. Jinak by
       * smazání nepoužitého štítku vazbu tiše odstranilo (kaskáda).
       */
      await lockWalletRow(tx, "tag", walletId, tagId);

      const { tag, usage } = await getTagUsage(tx, walletId, tagId);

      /*
       * Opakovaný požadavek na archivaci
       * není chyba.
       */
      if (tag.archivedAt) {
        return {
          mode: "archived" as const,

          usage,
        };
      }

      /*
       * Rozpracované importy štítek nedrží:
       * odebere se z nich v obou případech.
       */
      await removeTagFromImportRows(tx, walletId, tag.id);

      /*
       * Nepoužitý štítek lze bezpečně
       * fyzicky odstranit.
       */
      if (usage.total === 0) {
        await tx.tag.delete({ where: { id: tag.id } });

        return {
          mode: "deleted" as const,

          usage,
        };
      }

      await tx.tag.update({
        where: { id: tag.id },

        data: { archivedAt: new Date() },
      });

      return {
        mode: "archived" as const,

        usage,
      };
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
        where: {
          id: tagId,

          walletId,
        },
      });

      if (!existing) {
        throw new ActionError("Štítek nebyl nalezen.");
      }

      /*
       * Obnovení aktivního štítku
       * je idempotentní.
       */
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
