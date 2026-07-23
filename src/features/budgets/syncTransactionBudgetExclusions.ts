import type {
  Prisma,
} from "@prisma/client";

interface TransactionSnapshot {
  id: string;
  walletId: string;
  type: string;
  date: Date;
  categoryId: string;
}

interface SyncInput {
  walletId: string;
  transaction: TransactionSnapshot;
  excludedBudgetIds?: string[];
}

export interface SyncResult {
  eligibleBudgetIds: string[];
  changedBudgetIds: string[];
}

function normalizeIds(
  ids: string[] | undefined,
): string[] {
  return Array.from(
    new Set(
      (ids ?? [])
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  );
}

/**
 * Vrátí rozpočty, do kterých transakce automaticky patří:
 * - stejná peněženka,
 * - transakce je výdaj,
 * - datum spadá do rozpočtu,
 * - rozpočet obsahuje kategorii transakce.
 */
export async function getEligibleBudgetIds(
  tx: Prisma.TransactionClient,
  {
    walletId,
    transaction,
  }: Omit<SyncInput, "excludedBudgetIds">,
): Promise<string[]> {
  if (
    transaction.walletId !==
    walletId
  ) {
    throw new Error(
      "Transakce nepatří do zadané peněženky.",
    );
  }

  if (
    transaction.type !==
    "expense"
  ) {
    return [];
  }

  const budgets =
    await tx.budget.findMany({
      where: {
        walletId,

        startDate: {
          lte:
            transaction.date,
        },

        endDate: {
          gt:
            transaction.date,
        },

        categoryLimits: {
          some: {
            categoryId:
              transaction.categoryId,
          },
        },
      },

      select: {
        id: true,
      },
    });

  return budgets.map(
    (budget) =>
      budget.id,
  );
}

/**
 * Synchronizuje explicitní vyloučení transakce.
 *
 * Absence záznamu znamená automatické zahrnutí.
 * Přítomnost záznamu znamená explicitní vyloučení.
 */
export async function syncTransactionBudgetExclusions(
  tx: Prisma.TransactionClient,
  {
    walletId,
    transaction,
    excludedBudgetIds,
  }: SyncInput,
): Promise<SyncResult> {
  const requestedExcludedIds =
    normalizeIds(
      excludedBudgetIds,
    );

  const eligibleBudgetIds =
    await getEligibleBudgetIds(
      tx,
      {
        walletId,
        transaction,
      },
    );

  const eligibleSet =
    new Set(
      eligibleBudgetIds,
    );

  const invalidId =
    requestedExcludedIds.find(
      (budgetId) =>
        !eligibleSet.has(
          budgetId,
        ),
    );

  if (invalidId) {
    throw new Error(
      "Transakci lze vyloučit pouze z odpovídajícího rozpočtu stejného měsíce a kategorie.",
    );
  }

  const currentExclusions =
    await tx.budgetTransactionExclusion.findMany({
      where: {
        transactionId:
          transaction.id,
      },
      select: {
        budgetId: true,
      },
    });

  const currentIds =
    currentExclusions.map(
      (exclusion) =>
        exclusion.budgetId,
    );

  const requestedSet =
    new Set(
      requestedExcludedIds,
    );

  const currentSet =
    new Set(
      currentIds,
    );

  const idsToDelete =
    currentIds.filter(
      (budgetId) =>
        !requestedSet.has(
          budgetId,
        ),
    );

  const idsToCreate =
    requestedExcludedIds.filter(
      (budgetId) =>
        !currentSet.has(
          budgetId,
        ),
    );

  if (
    idsToDelete.length > 0
  ) {
    await tx.budgetTransactionExclusion.deleteMany({
      where: {
        transactionId:
          transaction.id,

        budgetId: {
          in:
            idsToDelete,
        },
      },
    });
  }

  if (
    idsToCreate.length > 0
  ) {
    await tx.budgetTransactionExclusion.createMany({
      data:
        idsToCreate.map(
          (budgetId) => ({
            budgetId,
            transactionId:
              transaction.id,
          }),
        ),

      skipDuplicates: true,
    });
  }

  const changedBudgetIds =
    Array.from(
      new Set([
        ...idsToDelete,
        ...idsToCreate,
      ]),
    );

  if (
    changedBudgetIds.length > 0
  ) {
    await tx.budget.updateMany({
      where: {
        walletId,

        id: {
          in:
            changedBudgetIds,
        },
      },

      data: {
        lastActivityAt:
          new Date(),
      },
    });
  }

  return {
    eligibleBudgetIds,
    changedBudgetIds,
  };
}