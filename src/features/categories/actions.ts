"use server";

import {
  Prisma,
  RecurringTransactionStatus,
} from "@prisma/client";

import {
  revalidatePath,
} from "next/cache";

import {
  requireWalletAccess,
} from "@/lib/auth-utils";

import {
  prisma,
} from "@/lib/prisma";

import type {
  CategoryType,
  CategoryUsageSummary,
  DeleteCategoryResult,
} from "./types";

import type {
  CategoryIconId,
} from "./category-icon-preset";

import {
  isCategoryIconId,
} from "./category-icon-preset";

export interface CategoryInput {
  name: string;
  type: CategoryType;
  icon: CategoryIconId;
  color: string;
}

const HEX_COLOR_PATTERN =
  /^#[0-9a-f]{6}$/i;

const MAX_TRANSACTION_ATTEMPTS =
  3;

function validateCategoryInput(
  data: CategoryInput,
): CategoryInput {
  const name =
    data.name.trim();

  if (
    name.length === 0 ||
    name.length > 80
  ) {
    throw new Error(
      "Neplatný název kategorie.",
    );
  }

  if (
    data.type !== "income" &&
    data.type !== "expense"
  ) {
    throw new Error(
      "Neplatný typ kategorie.",
    );
  }

  if (
    !isCategoryIconId(
      data.icon,
    )
  ) {
    throw new Error(
      "Neplatná ikona kategorie.",
    );
  }

  if (
    !HEX_COLOR_PATTERN.test(
      data.color,
    )
  ) {
    throw new Error(
      "Neplatná barva kategorie.",
    );
  }

  return {
    ...data,

    name,

    color:
      data.color.toUpperCase(),
  };
}

function isPrismaWriteConflict(
  error: unknown,
): boolean {
  return (
    error instanceof
      Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

function isPrismaUniqueConstraintError(
  error: unknown,
): boolean {
  return (
    error instanceof
      Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

async function runSerializableWithRetry<T>(
  operation: (
    tx: Prisma.TransactionClient,
  ) => Promise<T>,
): Promise<T> {
  let lastError:
    | unknown;

  for (
    let attempt = 1;
    attempt <=
      MAX_TRANSACTION_ATTEMPTS;
    attempt += 1
  ) {
    try {
      return await prisma.$transaction(
        operation,
        {
          isolationLevel:
            "Serializable",
        },
      );
    } catch (error) {
      lastError =
        error;

      if (
        !isPrismaWriteConflict(
          error,
        ) ||
        attempt ===
          MAX_TRANSACTION_ATTEMPTS
      ) {
        throw error;
      }
    }
  }

  throw (
    lastError ??
    new Error(
      "Databázovou změnu se nepodařilo dokončit.",
    )
  );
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
    importRows,
  ] =
    await Promise.all([
      tx.transaction.count({
        where: {
          categoryId,
        },
      }),

      tx.recurringTransaction.count({
        where: {
          categoryId,
        },
      }),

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

      tx.budgetCategoryLimit.count({
        where: {
          categoryId,
        },
      }),

      /*
       * TransactionImportRow nemá vůči Category
       * databázovou relaci, proto ji kontrolujeme
       * explicitně přes uložené categoryId.
       */
      tx.transactionImportRow.count({
        where: {
          categoryId,
        },
      }),
    ]);

  return {
    transactions,
    recurringTransactions,
    activeRecurringTransactions,
    budgetLimits,
    importRows,

    /*
     * activeRecurringTransactions je podmnožinou
     * recurringTransactions, proto se do total
     * nepřičítá podruhé.
     */
    total:
      transactions +
      recurringTransactions +
      budgetLimits +
      importRows,
  };
}

function revalidateCategoryViews(
  walletId: string,
): void {
  revalidatePath(
    `/${walletId}`,
  );

  revalidatePath(
    `/${walletId}/kategorie`,
  );

  revalidatePath(
    `/${walletId}/transakce`,
  );

  revalidatePath(
    `/${walletId}/pravidelne`,
  );

  revalidatePath(
    `/${walletId}/rozpocty`,
  );

  revalidatePath(
    `/${walletId}/import`,
  );
}

export async function createCategory(
  walletId: string,
  input: CategoryInput,
) {
  await requireWalletAccess(
    walletId,
  );

  const data =
    validateCategoryInput(
      input,
    );

  const existing =
    await prisma.category.findFirst({
      where: {
        walletId,
        name:
          data.name,
        type:
          data.type,
      },

      select: {
        archivedAt:
          true,
      },
    });

  if (existing) {
    if (
      existing.archivedAt
    ) {
      throw new Error(
        "Kategorie se stejným názvem je archivovaná. Obnovte původní kategorii.",
      );
    }

    throw new Error(
      "Kategorie se stejným názvem a typem už existuje.",
    );
  }

  try {
    await prisma.category.create({
      data: {
        ...data,
        walletId,
      },
    });
  } catch (error) {
    /*
     * Ochrana proti dvěma současným požadavkům,
     * které oba prošly předchozí kontrolou.
     */
    if (
      isPrismaUniqueConstraintError(
        error,
      )
    ) {
      throw new Error(
        "Kategorie se stejným názvem a typem už existuje.",
      );
    }

    throw error;
  }

  revalidateCategoryViews(
    walletId,
  );
}

export async function updateCategory(
  walletId: string,
  categoryId: string,
  input: CategoryInput,
) {
  await requireWalletAccess(
    walletId,
  );

  const data =
    validateCategoryInput(
      input,
    );

  try {
    await runSerializableWithRetry(
      async (tx) => {
        const existing =
          await tx.category.findFirst({
            where: {
              id:
                categoryId,

              walletId,
            },

            select: {
              id:
                true,

              type:
                true,
            },
          });

        if (!existing) {
          throw new Error(
            "Kategorie nebyla nalezena.",
          );
        }

        const duplicate =
          await tx.category.findFirst({
            where: {
              walletId,

              name:
                data.name,

              type:
                data.type,

              NOT: {
                id:
                  categoryId,
              },
            },

            select: {
              archivedAt:
                true,
            },
          });

        if (duplicate) {
          if (
            duplicate.archivedAt
          ) {
            throw new Error(
              "Kategorie se stejným názvem je archivovaná. Obnovte původní kategorii nebo zvolte jiný název.",
            );
          }

          throw new Error(
            "Kategorie se stejným názvem a typem už existuje.",
          );
        }

        /*
         * Typ ovlivňuje validitu historických
         * transakcí, rozpočtů a plánů.
         *
         * Název, barvu a ikonu lze měnit vždy.
         */
        if (
          data.type !==
          existing.type
        ) {
          const usage =
            await getCategoryUsage(
              tx,
              categoryId,
            );

          if (
            usage.total >
            0
          ) {
            throw new Error(
              "Typ používané kategorie nelze změnit. Název, barvu a ikonu změnit můžete.",
            );
          }
        }

        const updateResult =
          await tx.category.updateMany({
            where: {
              id:
                categoryId,

              walletId,
            },

            data,
          });

        if (
          updateResult.count !==
          1
        ) {
          throw new Error(
            "Kategorie byla mezitím změněna.",
          );
        }
      },
    );
  } catch (error) {
    if (
      isPrismaUniqueConstraintError(
        error,
      )
    ) {
      throw new Error(
        "Kategorie se stejným názvem a typem už existuje.",
      );
    }

    throw error;
  }

  revalidateCategoryViews(
    walletId,
  );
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
): Promise<DeleteCategoryResult> {
  await requireWalletAccess(
    walletId,
  );

  const result =
    await runSerializableWithRetry(
      async (tx) => {
        const existing =
          await tx.category.findFirst({
            where: {
              id:
                categoryId,

              walletId,
            },

            select: {
              id:
                true,

              archivedAt:
                true,
            },
          });

        if (!existing) {
          throw new Error(
            "Kategorie nebyla nalezena.",
          );
        }

        const usage =
          await getCategoryUsage(
            tx,
            categoryId,
          );

        /*
         * Opakovaný požadavek na již archivovanou
         * kategorii nic dalšího nemění.
         */
        if (
          existing.archivedAt
        ) {
          return {
            mode:
              "archived" as const,

            usage,
          };
        }

        if (
          usage.activeRecurringTransactions >
          0
        ) {
          throw new Error(
            usage.activeRecurringTransactions ===
              1
              ? "Kategorie je používána aktivní nebo pozastavenou pravidelnou platbou. Nejdříve jí vyberte jinou kategorii nebo ji ukončete."
              : `Kategorie je používána ${usage.activeRecurringTransactions} aktivními nebo pozastavenými pravidelnými platbami. Nejdříve jim vyberte jinou kategorii nebo je ukončete.`,
          );
        }

        if (
          usage.total ===
          0
        ) {
          const deleteResult =
            await tx.category.deleteMany({
              where: {
                id:
                  categoryId,

                walletId,
              },
            });

          if (
            deleteResult.count !==
            1
          ) {
            throw new Error(
              "Kategorie byla mezitím změněna.",
            );
          }

          return {
            mode:
              "deleted" as const,

            usage,
          };
        }

        /*
         * Rozpracované importy patří do
         * současného pracovního toku.
         *
         * Archivovaná kategorie z nich bude
         * odebrána, aby uživatel musel vybrat
         * některou aktivní kategorii.
         */
        await tx.transactionImportRow.updateMany({
          where: {
            categoryId,

            import: {
              status:
                "pending",
            },
          },

          data: {
            categoryId:
              null,
          },
        });

        const archiveResult =
          await tx.category.updateMany({
            where: {
              id:
                categoryId,

              walletId,

              archivedAt:
                null,
            },

            data: {
              archivedAt:
                new Date(),
            },
          });

        if (
          archiveResult.count !==
          1
        ) {
          throw new Error(
            "Kategorie byla mezitím změněna.",
          );
        }

        return {
          mode:
            "archived" as const,

          usage,
        };
      },
    );

  revalidateCategoryViews(
    walletId,
  );

  return result;
}

export async function restoreCategory(
  walletId: string,
  categoryId: string,
) {
  await requireWalletAccess(
    walletId,
  );

  await runSerializableWithRetry(
    async (tx) => {
      const existing =
        await tx.category.findFirst({
          where: {
            id:
              categoryId,

            walletId,
          },

          select: {
            archivedAt:
              true,
          },
        });

      if (!existing) {
        throw new Error(
          "Kategorie nebyla nalezena.",
        );
      }

      /*
       * Obnovení je idempotentní.
       */
      if (
        !existing.archivedAt
      ) {
        return;
      }

      const restoreResult =
        await tx.category.updateMany({
          where: {
            id:
              categoryId,

            walletId,

            archivedAt: {
              not:
                null,
            },
          },

          data: {
            archivedAt:
              null,
          },
        });

      if (
        restoreResult.count !==
        1
      ) {
        throw new Error(
          "Kategorie byla mezitím změněna.",
        );
      }
    },
  );

  revalidateCategoryViews(
    walletId,
  );
}