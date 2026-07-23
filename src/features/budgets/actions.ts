"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import type { Prisma } from "@prisma/client";

import { requireWalletAccess } from "@/lib/auth-utils";

import { requireHistoryPeriod, type MonthKey } from "@/lib/history/period";

interface BudgetAmountsInput {
  name: string;
  totalAmount: number;
  categoryLimits?: Record<string, number>;
}

interface CreateBudgetInput extends BudgetAmountsInput {
  month: MonthKey;
  note?: string;
}

interface NormalizedCategoryLimit {
  categoryId: string;
  amount: number;
}

const MAX_TRANSACTION_ATTEMPTS = 3;

function isPrismaWriteConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }

  return (
    (
      error as {
        code?: unknown;
      }
    ).code === "P2034"
  );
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
        !isPrismaWriteConflict(error) ||
        attempt === MAX_TRANSACTION_ATTEMPTS
      ) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error("Databázovou změnu se nepodařilo dokončit.");
}

function normalizeBudgetName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new Error("Název rozpočtu je povinný.");
  }

  return normalized;
}

function validateTotalAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Celková částka rozpočtu musí být kladné číslo.");
  }
}

function normalizeCategoryLimits(
  totalAmount: number,
  limits: Record<string, number> | undefined,
): NormalizedCategoryLimit[] {
  const normalized: NormalizedCategoryLimit[] = [];

  let allocatedAmount = 0;

  Object.entries(limits ?? {}).forEach(([categoryId, amount]) => {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error("Limit kategorie musí být nezáporné číslo.");
    }

    if (amount === 0) {
      return;
    }

    normalized.push({
      categoryId,
      amount,
    });

    allocatedAmount += amount;
  });

  if (allocatedAmount > totalAmount) {
    throw new Error(
      "Součet limitů kategorií nesmí překročit celkový rozpočet.",
    );
  }

  return normalized;
}

async function requireValidExpenseCategories(
  db: Pick<Prisma.TransactionClient, "category">,
  walletId: string,
  limits: NormalizedCategoryLimit[],
  allowedArchivedCategoryIds: ReadonlySet<string> = new Set<string>(),
): Promise<void> {
  if (limits.length === 0) {
    return;
  }

  const categoryIds = limits.map((limit) => limit.categoryId);

  const categories = await db.category.findMany({
    where: {
      walletId,

      type: "expense",

      id: {
        in: categoryIds,
      },
    },

    select: {
      id: true,

      archivedAt: true,
    },
  });

  if (categories.length !== categoryIds.length) {
    throw new Error(
      "Jedna nebo více kategorií neexistuje, není výdajová nebo nepatří do této peněženky.",
    );
  }

  const containsInvalidArchivedCategory = categories.some(
    (category) =>
      category.archivedAt !== null &&
      !allowedArchivedCategoryIds.has(category.id),
  );

  if (containsInvalidArchivedCategory) {
    throw new Error("Archivovanou kategorii nelze nově přidat do rozpočtu.");
  }
}

function revalidateBudgetViews(walletId: string, budgetId?: string): void {
  revalidatePath(`/${walletId}`);

  revalidatePath(`/${walletId}/rozpocty`);

  if (budgetId) {
    revalidatePath(`/${walletId}/rozpocty/${budgetId}`);
  }
}

export async function createBudget(walletId: string, data: CreateBudgetInput) {
  await requireWalletAccess(walletId);

  const name = normalizeBudgetName(data.name);

  validateTotalAmount(data.totalAmount);

  const period = requireHistoryPeriod(data.month);

  const categoryLimits = normalizeCategoryLimits(
    data.totalAmount,
    data.categoryLimits,
  );

  const budget = await runSerializableWithRetry(async (tx) => {
    await requireValidExpenseCategories(tx, walletId, categoryLimits);

    return tx.budget.create({
      data: {
        walletId,

        name,

        totalAmount: data.totalAmount,

        note: data.note?.trim() || null,

        startDate: period.start,

        endDate: period.endExclusive,

        categoryLimits: {
          create: categoryLimits,
        },
      },
    });
  });

  revalidateBudgetViews(walletId, budget.id);

  return budget;
}

export async function updateBudget(
  walletId: string,
  budgetId: string,
  data: BudgetAmountsInput,
) {
  await requireWalletAccess(walletId);

  const name = normalizeBudgetName(data.name);

  validateTotalAmount(data.totalAmount);

  const categoryLimits = normalizeCategoryLimits(
    data.totalAmount,
    data.categoryLimits,
  );
  
  const budget =
  await runSerializableWithRetry(
    async (tx) => {
      const existingBudget =
        await tx.budget.findFirst({
          where: {
            id:
              budgetId,

            walletId,
          },

          select: {
            id:
              true,

            categoryLimits: {
              select: {
                categoryId:
                  true,
              },
            },
          },
        });

      if (
        !existingBudget
      ) {
        throw new Error(
          "Rozpočet nebyl nalezen.",
        );
      }

      const existingCategoryIds =
        new Set(
          existingBudget
            .categoryLimits
            .map(
              (limit) =>
                limit.categoryId,
            ),
        );

      await requireValidExpenseCategories(
        tx,
        walletId,
        categoryLimits,
        existingCategoryIds,
      );

      await tx.budgetCategoryLimit.deleteMany({
        where: {
          budgetId,
        },
      });

      return tx.budget.update({
        where: {
          id:
            existingBudget.id,
        },

        data: {
          name,

          totalAmount:
            data.totalAmount,

          lastActivityAt:
            new Date(),

          categoryLimits: {
            create:
              categoryLimits,
          },
        },
      });
    },
  );

  revalidateBudgetViews(walletId, budget.id);

  return budget;
}

export async function setBudgetTransactionIncluded(
  walletId: string,
  budgetId: string,
  transactionId: string,
  included: boolean,
) {
  await requireWalletAccess(walletId);

  await prisma.$transaction(async (tx) => {
    const [budget, transaction] = await Promise.all([
      tx.budget.findFirst({
        where: {
          id: budgetId,
          walletId,
        },
        select: {
          id: true,
          startDate: true,
          endDate: true,

          categoryLimits: {
            select: {
              categoryId: true,
            },
          },
        },
      }),

      tx.transaction.findFirst({
        where: {
          id: transactionId,
          walletId,
        },
        select: {
          id: true,
          type: true,
          date: true,
          categoryId: true,
        },
      }),
    ]);

    if (!budget || !transaction) {
      throw new Error("Rozpočet nebo transakce nebyly nalezeny.");
    }

    const categoryIsIncluded = budget.categoryLimits.some(
      (limit) => limit.categoryId === transaction.categoryId,
    );

    const dateIsIncluded =
      transaction.date >= budget.startDate && transaction.date < budget.endDate;

    if (
      transaction.type !== "expense" ||
      !categoryIsIncluded ||
      !dateIsIncluded
    ) {
      throw new Error(
        "Transakce podle aktuálních pravidel do rozpočtu nepatří.",
      );
    }

    if (included) {
      await tx.budgetTransactionExclusion.deleteMany({
        where: {
          budgetId,
          transactionId,
        },
      });
    } else {
      await tx.budgetTransactionExclusion.upsert({
        where: {
          budgetId_transactionId: {
            budgetId,
            transactionId,
          },
        },

        update: {},

        create: {
          budgetId,
          transactionId,
        },
      });
    }

    await tx.budget.update({
      where: {
        id: budget.id,
      },

      data: {
        lastActivityAt: new Date(),
      },
    });
  });

  revalidateBudgetViews(walletId, budgetId);
}

export async function deleteBudget(walletId: string, budgetId: string) {
  await requireWalletAccess(walletId);

  const result = await prisma.budget.deleteMany({
    where: {
      id: budgetId,
      walletId,
    },
  });

  if (result.count === 0) {
    throw new Error("Rozpočet nebyl nalezen.");
  }

  revalidateBudgetViews(walletId, budgetId);
}
