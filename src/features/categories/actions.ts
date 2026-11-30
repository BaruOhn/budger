"use server";

import { ActionError, runAction, type ActionResult } from "@/lib/action-result";

import { RecurringTransactionStatus, type Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";

import { requireWalletAccess } from "@/lib/auth-utils";

import { prisma } from "@/lib/prisma";

import { isUniqueConstraintError } from "@/lib/prisma-errors";

import { runTransactionWithRetry } from "@/lib/prisma-transaction";

import { lockWalletRow } from "@/lib/row-lock";

import type {
  TransactionType,
  CategoryUsageSummary,
  DeleteCategoryResult,
} from "./types";

import { isCategoryIconId, type CategoryIconId } from "./category-icon-preset";

import { parsePaletteColor } from "@/lib/defaultColors";

import { parseTransactionType } from "@/lib/transaction-type";

import { removeCategoryFromImportRows } from "@/features/transactions/import/pendingRows";

import { MAX_CATEGORY_NAME_LENGTH } from "./constants";

export interface CategoryInput {
  name: string;
  type: TransactionType;
  icon: CategoryIconId;
  color: string;
}

function validateCategoryInput(data: CategoryInput): CategoryInput {
  const name = data.name.trim();

  if (!name) {
    throw new ActionError("Název kategorie je povinný.");
  }

  if (name.length > MAX_CATEGORY_NAME_LENGTH) {
    throw new ActionError(
      `Název kategorie může mít maximálně ${MAX_CATEGORY_NAME_LENGTH} znaků.`,
    );
  }

  if (!isCategoryIconId(data.icon)) {
    throw new ActionError("Neplatná ikona kategorie.");
  }

  return {
    name,
    type: parseTransactionType(data.type),
    icon: data.icon,
    color: parsePaletteColor(data.color),
  };
}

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

  return {
    transactions,
    recurringTransactions,
    activeRecurringTransactions,
    budgetLimits,

    /*
     * activeRecurringTransactions je podmnožinou
     * recurringTransactions, proto se do total
     * nepřičítá podruhé. Rozpracované importy
     * se nepočítají (viz removeCategoryFromImportRows).
     */
    total: transactions + recurringTransactions + budgetLimits,
  };
}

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

    const data = validateCategoryInput(input);

    const existing = await prisma.category.findFirst({
      where: { walletId, name: data.name, type: data.type },

      select: { archivedAt: true },
    });

    if (existing) {
      if (existing.archivedAt) {
        throw new ActionError(
          "Kategorie se stejným názvem je archivovaná. Obnovte původní kategorii.",
        );
      }

      throw new ActionError("Kategorie se stejným názvem a typem už existuje.");
    }

    try {
      await prisma.category.create({ data: { ...data, walletId } });
    } catch (error) {
      /*
       * Ochrana proti dvěma současným požadavkům,
       * které oba prošly předchozí kontrolou.
       */
      if (isUniqueConstraintError(error)) {
        throw new ActionError(
          "Kategorie se stejným názvem a typem už existuje.",
        );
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

    const data = validateCategoryInput(input);

    try {
      await runTransactionWithRetry(async (tx) => {
        /*
         * Zámek: typ se smí změnit jen u nepoužité kategorie.
         * Souběžně ukládaná transakce s touto kategorií se buď
         * dokončí dřív a započítá se do použití, nebo počká.
         */
        await lockWalletRow(tx, "category", walletId, categoryId);

        const existing = await tx.category.findFirst({
          where: {
            id: categoryId,

            walletId,
          },

          select: {
            id: true,

            type: true,
          },
        });

        if (!existing) {
          throw new ActionError("Kategorie nebyla nalezena.");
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
          if (duplicate.archivedAt) {
            throw new ActionError(
              "Kategorie se stejným názvem je archivovaná. Obnovte původní kategorii nebo zvolte jiný název.",
            );
          }

          throw new ActionError(
            "Kategorie se stejným názvem a typem už existuje.",
          );
        }

        /*
         * Typ ovlivňuje validitu historických
         * transakcí, rozpočtů a plánů.
         *
         * Název, barvu a ikonu lze měnit vždy.
         */
        if (data.type !== existing.type) {
          const usage = await getCategoryUsage(tx, categoryId);

          if (usage.total > 0) {
            throw new ActionError(
              "Typ používané kategorie nelze změnit. Název, barvu a ikonu změnit můžete.",
            );
          }

          // Kategorie by už neodpovídala typu řádků rozpracovaného importu.
          await removeCategoryFromImportRows(tx, walletId, categoryId);
        }

        const updateResult = await tx.category.updateMany({
          where: {
            id: categoryId,

            walletId,
          },

          data,
        });

        if (updateResult.count !== 1) {
          throw new ActionError("Kategorie byla mezitím změněna.");
        }
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ActionError(
          "Kategorie se stejným názvem a typem už existuje.",
        );
      }

      throw error;
    }

    revalidateCategoryViews(walletId);
  });
}

/**
 * Uživatelské „smazání“:
 *
 * - nepoužitá kategorie se fyzicky odstraní,
 * - používaná kategorie se archivuje,
 * - aktivní pravidelné plány musí být
 *   nejdříve převedeny nebo ukončeny.
 */
export async function deleteCategory(
  walletId: string,
  categoryId: string,
): Promise<ActionResult<DeleteCategoryResult>> {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const result = await runTransactionWithRetry(async (tx) => {
      /*
       * Zámek: souběžně vytvářená transakce, rozpočet nebo plán
       * s touto kategorií počká, nebo se dokončí dřív a započítá
       * se do použití (kategorie se pak archivuje, ne smaže).
       */
      await lockWalletRow(tx, "category", walletId, categoryId);

      const existing = await tx.category.findFirst({
        where: {
          id: categoryId,

          walletId,
        },

        select: {
          id: true,

          archivedAt: true,
        },
      });

      if (!existing) {
        throw new ActionError("Kategorie nebyla nalezena.");
      }

      const usage = await getCategoryUsage(tx, categoryId);

      /*
       * Opakovaný požadavek na již archivovanou
       * kategorii nic dalšího nemění.
       */
      if (existing.archivedAt) {
        return {
          mode: "archived" as const,

          usage,
        };
      }

      if (usage.activeRecurringTransactions > 0) {
        throw new ActionError(
          usage.activeRecurringTransactions === 1
            ? "Kategorie je používána aktivní nebo pozastavenou pravidelnou platbou. Nejdříve jí vyberte jinou kategorii nebo ji ukončete."
            : `Kategorie je používána ${usage.activeRecurringTransactions} aktivními nebo pozastavenými pravidelnými platbami. Nejdříve jim vyberte jinou kategorii nebo je ukončete.`,
        );
      }

      /*
       * Rozpracované importy kategorii nedrží: odebere
       * se z nich a uživatel při kontrole vybere jinou.
       */
      await removeCategoryFromImportRows(tx, walletId, categoryId);

      if (usage.total === 0) {
        const deleteResult = await tx.category.deleteMany({
          where: {
            id: categoryId,

            walletId,
          },
        });

        if (deleteResult.count !== 1) {
          throw new ActionError("Kategorie byla mezitím změněna.");
        }

        return {
          mode: "deleted" as const,

          usage,
        };
      }

      const archiveResult = await tx.category.updateMany({
        where: {
          id: categoryId,

          walletId,

          archivedAt: null,
        },

        data: { archivedAt: new Date() },
      });

      if (archiveResult.count !== 1) {
        throw new ActionError("Kategorie byla mezitím změněna.");
      }

      return {
        mode: "archived" as const,

        usage,
      };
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
        where: {
          id: categoryId,

          walletId,
        },

        select: { archivedAt: true },
      });

      if (!existing) {
        throw new ActionError("Kategorie nebyla nalezena.");
      }

      /*
       * Obnovení je idempotentní.
       */
      if (!existing.archivedAt) {
        return;
      }

      const restoreResult = await tx.category.updateMany({
        where: {
          id: categoryId,

          walletId,

          archivedAt: { not: null },
        },

        data: { archivedAt: null },
      });

      if (restoreResult.count !== 1) {
        throw new ActionError("Kategorie byla mezitím změněna.");
      }
    });

    revalidateCategoryViews(walletId);
  });
}
