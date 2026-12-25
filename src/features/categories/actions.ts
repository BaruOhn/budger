"use server";

import { revalidatePath } from "next/cache";
import { RecurringTransactionStatus, type Prisma } from "@prisma/client";

import { removeCategoryFromImportRows } from "@/features/transactions/import/pending-rows";
import { ActionError, runAction, type ActionResult } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { lockWalletRow } from "@/lib/row-lock";

import { toCategoryUsage } from "./category-usage";
import type {
  CategoryInput,
  CategoryUsageSummary,
  DeleteCategoryResult,
} from "./types";
import { parseCategoryInput } from "./validation";

const NOT_FOUND_MESSAGE = "Kategorie nebyla nalezena.";
const DUPLICATE_MESSAGE = "Kategorie se stejným názvem a typem už existuje.";
const CHANGED_MESSAGE = "Kategorie byla mezitím změněna.";

async function getCategoryUsage(
  tx: Prisma.TransactionClient,
  categoryId: string,
): Promise<CategoryUsageSummary> {
  const [
    transactions,
    recurringTransactions,
    activeRecurringTransactions,
    budgetLimits,
  ] = await Promise.all([
    tx.transaction.count({ where: { categoryId } }),
    tx.recurringTransaction.count({ where: { categoryId } }),
    tx.recurringTransaction.count({
      where: {
        categoryId,
        status: {
          in: [
            RecurringTransactionStatus.ACTIVE,
            RecurringTransactionStatus.PAUSED,
          ],
        },
      },
    }),
    tx.budgetCategoryLimit.count({ where: { categoryId } }),
  ]);

  return toCategoryUsage({
    transactions,
    recurringTransactions,
    activeRecurringTransactions,
    budgetLimits,
  });
}

// Kategorie se ukazují ve výběrech na všech těchto stránkách.
function revalidateCategoryViews(walletId: string): void {
  revalidatePath(`/${walletId}`);
  revalidatePath(`/${walletId}/nastaveni/kategorie`);
  revalidatePath(`/${walletId}/transakce`);
  revalidatePath(`/${walletId}/transakce/pravidelne`);
  revalidatePath(`/${walletId}/rozpocty`);
  revalidatePath(`/${walletId}/transakce/import`);
}

export async function createCategory(walletId: string, input: CategoryInput) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const data = parseCategoryInput(input);

    const existing = await prisma.category.findFirst({
      where: { walletId, name: data.name, type: data.type },
      select: { archivedAt: true },
    });

    if (existing) {
      throw new ActionError(
        existing.archivedAt
          ? "Kategorie se stejným názvem je archivovaná. Obnov původní kategorii."
          : DUPLICATE_MESSAGE,
      );
    }

    try {
      await prisma.category.create({ data: { ...data, walletId } });
    } catch (error) {
      // Dva souběžné požadavky mohou kontrolou výše projít oba.
      if (isUniqueConstraintError(error)) {
        throw new ActionError(DUPLICATE_MESSAGE);
      }

      throw error;
    }

    revalidateCategoryViews(walletId);
  });
}

export async function updateCategory(
  walletId: string,
  categoryId: string,
  input: CategoryInput,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const data = parseCategoryInput(input);

    try {
      await runTransactionWithRetry(async (tx) => {
        /*
         * Typ smí změnit jen nepoužitá kategorie. Zámek zajistí, že se
         * souběžně ukládaná transakce s touto kategorií buď dokončí dřív
         * a započítá do použití, nebo počká.
         */
        await lockWalletRow(tx, "category", walletId, categoryId);

        const existing = await tx.category.findFirst({
          where: { id: categoryId, walletId },
          select: { type: true },
        });

        if (!existing) {
          throw new ActionError(NOT_FOUND_MESSAGE);
        }

        const duplicate = await tx.category.findFirst({
          where: {
            walletId,
            name: data.name,
            type: data.type,
            NOT: { id: categoryId },
          },
          select: { archivedAt: true },
        });

        if (duplicate) {
          throw new ActionError(
            duplicate.archivedAt
              ? "Kategorie se stejným názvem je archivovaná. Obnov původní kategorii, nebo zvol jiný název."
              : DUPLICATE_MESSAGE,
          );
        }

        // Jiný typ by neodpovídal transakcím, rozpočtům a plánům s kategorií.
        if (data.type !== existing.type) {
          const usage = await getCategoryUsage(tx, categoryId);

          if (usage.total > 0) {
            throw new ActionError(
              "Typ používané kategorie nelze změnit. Název, barvu a ikonu změnit můžeš.",
            );
          }

          // Kategorie by už neodpovídala typu řádků rozpracovaného importu.
          await removeCategoryFromImportRows(tx, walletId, categoryId);
        }

        const { count } = await tx.category.updateMany({
          where: { id: categoryId, walletId },
          data,
        });

        if (count !== 1) {
          throw new ActionError(CHANGED_MESSAGE);
        }
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ActionError(DUPLICATE_MESSAGE);
      }

      throw error;
    }

    revalidateCategoryViews(walletId);
  });
}

/**
 * Smaže nepoužitou kategorii, používanou archivuje.
 *
 * Archivovaná kategorie zůstane u starých záznamů, ale nejde ji nově
 * vybrat. Aktivní a pozastavené pravidelné platby ji ale potřebují dál,
 * proto je musí uživatel nejdřív převést na jinou kategorii.
 *
 * @throws {ActionError} když kategorii používá aktivní pravidelná platba.
 */
export async function deleteCategory(
  walletId: string,
  categoryId: string,
): Promise<ActionResult<DeleteCategoryResult>> {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const result = await runTransactionWithRetry(async (tx) => {
      /*
       * Souběžně vytvářená transakce, rozpočet nebo plán s touto
       * kategorií počká, nebo se dokončí dřív a započítá do použití
       * (kategorii pak archivujeme, ne smažeme).
       */
      await lockWalletRow(tx, "category", walletId, categoryId);

      const existing = await tx.category.findFirst({
        where: { id: categoryId, walletId },
        select: { archivedAt: true },
      });

      if (!existing) {
        throw new ActionError(NOT_FOUND_MESSAGE);
      }

      const usage = await getCategoryUsage(tx, categoryId);

      // Opakovaný požadavek (např. z druhého okna) už nic nemění.
      if (existing.archivedAt) {
        return { mode: "archived" as const, usage };
      }

      if (usage.activeRecurringTransactions > 0) {
        throw new ActionError(
          usage.activeRecurringTransactions === 1
            ? "Kategorie je používána aktivní nebo pozastavenou pravidelnou platbou. Nejdřív jí vyber jinou kategorii, nebo ji smaž."
            : `Kategorie je používána ${usage.activeRecurringTransactions} aktivními nebo pozastavenými pravidelnými platbami. Nejdřív jim vyber jinou kategorii, nebo je smaž.`,
        );
      }

      // Uživatel při kontrole importu jen vybere jinou kategorii.
      await removeCategoryFromImportRows(tx, walletId, categoryId);

      if (usage.total === 0) {
        const { count } = await tx.category.deleteMany({
          where: { id: categoryId, walletId },
        });

        if (count !== 1) {
          throw new ActionError(CHANGED_MESSAGE);
        }

        return { mode: "deleted" as const, usage };
      }

      const { count } = await tx.category.updateMany({
        where: { id: categoryId, walletId, archivedAt: null },
        data: { archivedAt: new Date() },
      });

      if (count !== 1) {
        throw new ActionError(CHANGED_MESSAGE);
      }

      return { mode: "archived" as const, usage };
    });

    revalidateCategoryViews(walletId);

    return result;
  });
}

export async function restoreCategory(walletId: string, categoryId: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    await runTransactionWithRetry(async (tx) => {
      const existing = await tx.category.findFirst({
        where: { id: categoryId, walletId },
        select: { archivedAt: true },
      });

      if (!existing) {
        throw new ActionError(NOT_FOUND_MESSAGE);
      }

      // Opakovaný požadavek už nic nemění.
      if (!existing.archivedAt) {
        return;
      }

      const { count } = await tx.category.updateMany({
        where: { id: categoryId, walletId, archivedAt: { not: null } },
        data: { archivedAt: null },
      });

      if (count !== 1) {
        throw new ActionError(CHANGED_MESSAGE);
      }
    });

    revalidateCategoryViews(walletId);
  });
}
