"use server";

import { revalidatePath } from "next/cache";

import {
  requireUsableCategories,
  type CategoryUse,
} from "@/features/categories/usable-categories";
import { monthKeyToUtcStart, shiftMonthKey } from "@/features/dashboard/trend";
import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount, roundMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import { parsePaletteColor } from "@/lib/default-colors";
import { requireHistoryPeriod, type MonthKey } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { lockWalletRow } from "@/lib/row-lock";

import { buildBudgetCarryOver, canCarryOverBudget } from "./budget-carry-over";
import { budgetTracksCategory } from "./budget-spending";
import { MAX_BUDGET_NAME_LENGTH } from "./constants";

interface BudgetInput {
  name: string;
  totalAmount: number;
  categoryLimits?: Record<string, number>;

  // Bez barvy použije nový rozpočet výchozí a úprava barvu nezmění.
  color?: string;
}

interface CreateBudgetInput extends BudgetInput {
  month: MonthKey;
}

interface NormalizedCategoryLimit {
  categoryId: string;
  amount: number;
}

function parseBudgetColor(color: unknown): string | undefined {
  return color === undefined ? undefined : parsePaletteColor(color);
}

function normalizeBudgetName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new ActionError("Název rozpočtu je povinný.");
  }

  if (normalized.length > MAX_BUDGET_NAME_LENGTH) {
    throw new ActionError(
      `Název rozpočtu může mít maximálně ${MAX_BUDGET_NAME_LENGTH} znaků.`,
    );
  }

  return normalized;
}

function validateTotalAmount(amount: number): void {
  if (!isMoneyAmount(amount)) {
    throw new ActionError(
      "Celková částka rozpočtu musí být kladné číslo s nejvýše dvěma desetinnými místy.",
    );
  }
}

// Nulový limit znamená kategorii bez limitu, proto ji vynecháme.
function normalizeCategoryLimits(
  totalAmount: number,
  limits: Record<string, number> | undefined,
): NormalizedCategoryLimit[] {
  const normalized: NormalizedCategoryLimit[] = [];
  let allocatedAmount = 0;

  for (const [categoryId, amount] of Object.entries(limits ?? {})) {
    if (!isMoneyAmount(amount, { allowZero: true })) {
      throw new ActionError(
        "Limit kategorie musí být nezáporné číslo s nejvýše dvěma desetinnými místy.",
      );
    }

    if (amount === 0) {
      continue;
    }

    normalized.push({ categoryId, amount });
    // Bez zaokrouhlení by součet 0,1 + 0,2 překročil rozpočet 0,3.
    allocatedAmount = roundMoneyAmount(allocatedAmount + amount);
  }

  if (allocatedAmount > totalAmount) {
    throw new ActionError(
      "Součet limitů kategorií nesmí překročit celkový rozpočet.",
    );
  }

  return normalized;
}

// Limity rozpočtu nastavujeme jen výdajovým kategoriím.
function toExpenseCategoryUses(
  limits: NormalizedCategoryLimit[],
): CategoryUse[] {
  return limits.map((limit) => ({
    categoryId: limit.categoryId,
    type: "expense",
  }));
}

function revalidateBudgetViews(walletId: string, budgetId?: string): void {
  revalidatePath(`/${walletId}`);
  revalidatePath(`/${walletId}/rozpocty`);

  if (budgetId) {
    revalidatePath(`/${walletId}/rozpocty/${budgetId}`);
  }
}

export async function createBudget(walletId: string, data: CreateBudgetInput) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const name = normalizeBudgetName(data.name);
    const color = parseBudgetColor(data.color);

    validateTotalAmount(data.totalAmount);

    // Starší měsíce rozpočty jen ukazují, nový jde založit v posledních 12.
    const period = requireHistoryPeriod(data.month, { recentOnly: true });
    const categoryLimits = normalizeCategoryLimits(
      data.totalAmount,
      data.categoryLimits,
    );

    const budget = await runTransactionWithRetry(async (tx) => {
      await requireUsableCategories(
        tx,
        walletId,
        toExpenseCategoryUses(categoryLimits),
      );

      return tx.budget.create({
        data: {
          walletId,
          createdById: userId,
          name,
          totalAmount: data.totalAmount,
          color,
          startDate: period.start,
          endDate: period.endExclusive,
          categoryLimits: { create: categoryLimits },
        },
      });
    });

    revalidateBudgetViews(walletId, budget.id);
  });
}

export async function updateBudget(
  walletId: string,
  budgetId: string,
  data: BudgetInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const name = normalizeBudgetName(data.name);
    const color = parseBudgetColor(data.color);

    validateTotalAmount(data.totalAmount);

    const categoryLimits = normalizeCategoryLimits(
      data.totalAmount,
      data.categoryLimits,
    );

    const budget = await runTransactionWithRetry(async (tx) => {
      // Bez zámku by se limity dvou souběžných uložení smíchaly.
      await lockWalletRow(tx, "budget", walletId, budgetId);

      const existingBudget = await tx.budget.findFirst({
        where: { id: budgetId, walletId },
        select: { id: true, categoryLimits: { select: { categoryId: true } } },
      });

      if (!existingBudget) {
        throw new ActionError("Rozpočet nebyl nalezen.");
      }

      // Archivovaná kategorie smí v rozpočtu jen zůstat.
      await requireUsableCategories(
        tx,
        walletId,
        toExpenseCategoryUses(categoryLimits),
        {
          allowArchived: new Set(
            existingBudget.categoryLimits.map((limit) => limit.categoryId),
          ),
        },
      );
      await tx.budgetCategoryLimit.deleteMany({ where: { budgetId } });

      return tx.budget.update({
        where: { id: existingBudget.id },
        data: {
          // Autora úprava nemění, karta novinek ale ukazuje poslední úpravu.
          lastEditedById: userId,
          lastEditedAt: new Date(),
          lastActivityAt: new Date(),
          name,
          totalAmount: data.totalAmount,
          color,
          categoryLimits: { create: categoryLimits },
        },
      });
    });

    revalidateBudgetViews(walletId, budget.id);
  });
}

/**
 * Zahrne transakci do čerpání rozpočtu, nebo ji z něj vyřadí. Transakci
 * samotnou ani ostatní rozpočty vyřazení nemění.
 *
 * @throws {ActionError} když transakce do rozpočtu podle jeho pravidel
 *   nepatří.
 */
export async function setBudgetTransactionIncluded(
  walletId: string,
  budgetId: string,
  transactionId: string,
  included: boolean,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    await prisma.$transaction(async (tx) => {
      const [budget, transaction] = await Promise.all([
        tx.budget.findFirst({
          where: { id: budgetId, walletId },
          select: {
            id: true,
            startDate: true,
            endDate: true,
            categoryLimits: { select: { categoryId: true } },
          },
        }),
        tx.transaction.findFirst({
          where: { id: transactionId, walletId },
          select: { id: true, type: true, date: true, categoryId: true },
        }),
      ]);

      if (!budget || !transaction) {
        throw new ActionError("Rozpočet nebo transakce nebyly nalezeny.");
      }

      // Vklad a výběr ze spoření nemají kategorii a do rozpočtů nepatří.
      const categoryIsIncluded =
        transaction.categoryId !== null &&
        budgetTracksCategory(
          budget.categoryLimits.map((limit) => limit.categoryId),
          transaction.categoryId,
        );
      const dateIsIncluded =
        transaction.date >= budget.startDate &&
        transaction.date < budget.endDate;

      if (
        transaction.type !== "expense" ||
        !categoryIsIncluded ||
        !dateIsIncluded
      ) {
        throw new ActionError(
          "Transakce podle aktuálních pravidel do rozpočtu nepatří.",
        );
      }

      if (included) {
        await tx.budgetTransactionExclusion.deleteMany({
          where: { budgetId, transactionId },
        });
      } else {
        await tx.budgetTransactionExclusion.upsert({
          where: { budgetId_transactionId: { budgetId, transactionId } },
          update: {},
          create: { budgetId, transactionId },
        });
      }

      await tx.budget.update({
        where: { id: budget.id },
        data: { lastActivityAt: new Date() },
      });
    });

    revalidateBudgetViews(walletId, budgetId);
  });
}

export async function deleteBudget(walletId: string, budgetId: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const result = await prisma.budget.deleteMany({
      where: { id: budgetId, walletId },
    });

    if (result.count === 0) {
      throw new ActionError("Rozpočet nebyl nalezen.");
    }

    revalidateBudgetViews(walletId, budgetId);
  });
}

/**
 * Připne rozpočet na Přehled, nebo ho odepne. V měsíci smí být připnutý
 * jen jeden rozpočet, připnutí proto ostatní rozpočty měsíce odepne.
 */
export async function setBudgetPinned(
  walletId: string,
  budgetId: string,
  pinned: boolean,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    if (typeof pinned !== "boolean") {
      throw new ActionError("Neplatná hodnota připnutí.");
    }

    await runTransactionWithRetry(async (tx) => {
      const budget = await tx.budget.findFirst({
        where: { id: budgetId, walletId },
        select: { startDate: true },
      });

      if (!budget) {
        throw new ActionError("Rozpočet nebyl nalezen.");
      }

      // Zámek rozpočtů měsíce: dvě souběžná připnutí proběhnou po sobě.
      await tx.$queryRaw`
        SELECT "id" FROM "Budget"
        WHERE "walletId" = ${walletId} AND "startDate" = ${budget.startDate}
        FOR UPDATE
      `;

      /*
       * Přímý SQL příkaz jako u cílů spoření: připnutí není úprava
       * rozpočtu, proto nemění `updatedAt`.
       */
      if (pinned) {
        await tx.$executeRaw`
          UPDATE "Budget" SET "pinned" = false
          WHERE "walletId" = ${walletId}
            AND "startDate" = ${budget.startDate}
            AND "pinned"
        `;
      }

      await tx.$executeRaw`
        UPDATE "Budget" SET "pinned" = ${pinned} WHERE "id" = ${budgetId}
      `;
    });

    revalidateBudgetViews(walletId);
    revalidatePath(`/${walletId}/nastaveni`);
  });
}

/**
 * Převede rozpočet z minulého měsíce do vybraného měsíce s názvem,
 * částkou, barvou a limity aktivních kategorií zdroje. Čerpání začíná
 * od nuly.
 *
 * @returns názvy vynechaných archivovaných kategorií, aby na ně stránka
 *   upozornila.
 * @throws {ActionError} když rozpočet se stejným názvem v měsíci už je,
 *   nebo zdroji zbyly jen archivované kategorie.
 */
export async function carryOverBudget(
  walletId: string,
  sourceBudgetId: string,
  month: MonthKey,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const period = requireHistoryPeriod(month, { recentOnly: true });
    const previousMonthStart = monthKeyToUtcStart(shiftMonthKey(month, -1));

    const result = await runTransactionWithRetry(async (tx) => {
      /*
       * Zámek zdroje: při dvojkliku nebo ze dvou oken druhý požadavek
       * počká a pak už uvidí převedený rozpočet se stejným názvem.
       */
      await lockWalletRow(tx, "budget", walletId, sourceBudgetId);

      const source = await tx.budget.findFirst({
        where: { id: sourceBudgetId, walletId, startDate: previousMonthStart },
        select: {
          id: true,
          name: true,
          color: true,
          totalAmount: true,
          pinned: true,
          categoryLimits: {
            select: {
              categoryId: true,
              amount: true,
              category: { select: { name: true, archivedAt: true } },
            },
          },
        },
      });

      if (!source) {
        throw new ActionError("Rozpočet z minulého měsíce nebyl nalezen.");
      }

      // Zámek rozpočtů cílového měsíce hlídá jediný připnutý jako `setBudgetPinned`.
      const monthBudgets = await tx.$queryRaw<
        { name: string; pinned: boolean }[]
      >`
        SELECT "name", "pinned" FROM "Budget"
        WHERE "walletId" = ${walletId} AND "startDate" = ${period.start}
        FOR UPDATE
      `;

      const [item] = buildBudgetCarryOver(
        [
          {
            id: source.id,
            name: source.name,
            totalAmount: toNumber(source.totalAmount),
            pinned: source.pinned,
            limits: source.categoryLimits.map((limit) => ({
              categoryId: limit.categoryId,
              categoryName: limit.category.name,
              amount: toNumber(limit.amount),
              archived: limit.category.archivedAt !== null,
            })),
          },
        ],
        monthBudgets.map((budget) => budget.name),
      );

      if (!item) {
        throw new ActionError(
          "Rozpočet s tímto názvem už v tomto měsíci existuje.",
        );
      }

      if (!canCarryOverBudget(item)) {
        throw new ActionError(
          "Všechny kategorie tohoto rozpočtu jsou archivované, proto ho nejde převést. Vytvoř nový rozpočet.",
        );
      }

      const categoryLimits = normalizeCategoryLimits(
        item.totalAmount,
        item.categoryLimits,
      );

      await requireUsableCategories(
        tx,
        walletId,
        toExpenseCategoryUses(categoryLimits),
      );

      const budget = await tx.budget.create({
        data: {
          walletId,
          createdById: userId,
          name: item.name,
          totalAmount: item.totalAmount,
          color: source.color,
          startDate: period.start,
          endDate: period.endExclusive,
          pinned: item.pinned && !monthBudgets.some((budget) => budget.pinned),
          categoryLimits: { create: categoryLimits },
        },
        select: { id: true, pinned: true },
      });

      return { budget, skippedCategoryNames: item.skippedCategoryNames };
    });

    revalidateBudgetViews(walletId, result.budget.id);

    // Připnutý rozpočet ukazuje i Nastavení peněženky.
    if (result.budget.pinned) {
      revalidatePath(`/${walletId}/nastaveni`);
    }

    return { skippedCategoryNames: result.skippedCategoryNames };
  });
}
