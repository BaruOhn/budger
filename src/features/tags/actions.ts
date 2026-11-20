"use server";

import { ActionError, runAction, type ActionResult } from "@/lib/action-result";

import type { Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import type { DeleteTagResult, TagUsageSummary } from "./types";

import { MAX_TAG_NAME_LENGTH } from "./constants";

import { DEFAULT_COLORS } from "@/lib/defaultColors";

import { removeTagFromImportRows } from "@/features/transactions/import/pendingRows";

interface TagInput {
  name: string;
  color: string;
}

const MAX_TRANSACTION_ATTEMPTS = 3;

function normalizeTagColor(value: string): string {
  const color = value.trim();

  const presetColor = DEFAULT_COLORS.find(
    (itemColor) => itemColor.toLowerCase() === color.toLowerCase(),
  );

  if (!presetColor) {
    throw new ActionError("Vyberte barvu z nabízené palety.");
  }

  return presetColor;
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

  return { name, color: normalizeTagColor(data.color) };
}

function hasPrismaCode(error: unknown, code: string): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }

  return (error as { code?: unknown }).code === code;
}

async function runSerializableWithRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: "Serializable",
      });
    } catch (error) {
      lastError = error;

      if (
        !hasPrismaCode(error, "P2034") ||
        attempt === MAX_TRANSACTION_ATTEMPTS
      ) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error("Databázovou změnu se nepodařilo dokončit.");
}

function revalidateTagViews(walletId: string): void {
  revalidatePath(`/${walletId}`);

  revalidatePath(`/${walletId}/stitky`);

  revalidatePath(`/${walletId}/transakce`);

  revalidatePath(`/${walletId}/import`);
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
      if (hasPrismaCode(error, "P2002")) {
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
      if (hasPrismaCode(error, "P2002")) {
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

    const result = await runSerializableWithRetry(async (tx) => {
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

    const tag = await runSerializableWithRetry(async (tx) => {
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
