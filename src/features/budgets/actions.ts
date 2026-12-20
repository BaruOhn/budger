"use server";

import { parsePaletteColor } from "@/lib/default-colors";

import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount, roundMoneyAmount } from "@/lib/amount";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { runTransactionWithRetry } from "@/lib/prisma-transaction";

import { lockWalletRow } from "@/lib/row-lock";

import {
  requireUsableCategories,
  type CategoryUse,
} from "@/features/categories/usable-categories";

import { requireWalletAccess } from "@/lib/auth-utils";

import { requireHistoryPeriod, type MonthKey } from "@/lib/history/period";

import { monthKeyToUtcStart, shiftMonthKey } from "@/features/dashboard/trend";
import { toNumber } from "@/lib/decimal";

import { buildBudgetCarryOver } from "./budget-carry-over";
import { budgetTracksCategory } from "./budget-spending";

interface BudgetAmountsInput {
  name: string;
  totalAmount: number;
  categoryLimits?: Record<string, number>;

  // Barva z palety (přání uživatelky 9. 12. 2026); bez ní výchozí.
  color?: string;
}

interface CreateBudgetInput extends BudgetAmountsInput {
  month: MonthKey;
  note?: string;
}

interface NormalizedCategoryLimit {
  categoryId: string;
  amount: number;
}

/*
 * Barva rozpočtu z formuláře: jen z palety (jako u peněženek a cílů).
 * Bez hodnoty `undefined` – databáze použije výchozí, úprava barvu nezmění.
 */
function parseBudgetColor(color: unknown): string | undefined {
  return color === undefined ? undefined : parsePaletteColor(color);
}

function normalizeBudgetName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new ActionError("Název rozpočtu je povinný.");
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

function normalizeCategoryLimits(
  totalAmount: number,
  limits: Record<string, number> | undefined,
): NormalizedCategoryLimit[] {
  const normalized: NormalizedCategoryLimit[] = [];

  let allocatedAmount = 0;

  Object.entries(limits ?? {}).forEach(([categoryId, amount]) => {
    if (!isMoneyAmount(amount, { allowZero: true })) {
      throw new ActionError(
        "Limit kategorie musí být nezáporné číslo s nejvýše dvěma desetinnými místy.",
      );
    }

    if (amount === 0) {
      return;
    }

    normalized.push({ categoryId, amount });

    // Bez zaokrouhlení by součet 0,1 + 0,2 překročil rozpočet 0,3.
    allocatedAmount = roundMoneyAmount(allocatedAmount + amount);
  });

  if (allocatedAmount > totalAmount) {
    throw new ActionError(
      "Součet limitů kategorií nesmí překročit celkový rozpočet.",
    );
  }

  return normalized;
}

// Limity rozpočtu se nastavují jen výdajovým kategoriím.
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
    // Autor nového záznamu (NEW-8 S4).
    const { userId } = await requireWalletAccess(walletId);

    const name = normalizeBudgetName(data.name);

    const color = parseBudgetColor(data.color);

    validateTotalAmount(data.totalAmount);

    // Nový rozpočet jen v posledních 12 měsících (rozhodnutí 33).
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

          note: data.note?.trim() || null,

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
  data: BudgetAmountsInput,
) {
  return runAction(async () => {
    // Kdo záznam upravuje – karta novinek (NEW-8 S5).
    const { userId } = await requireWalletAccess(walletId);

    const name = normalizeBudgetName(data.name);

    const color = parseBudgetColor(data.color);

    validateTotalAmount(data.totalAmount);

    const categoryLimits = normalizeCategoryLimits(
      data.totalAmount,
      data.categoryLimits,
    );

    const budget = await runTransactionWithRetry(async (tx) => {
      /*
       * Zámek: dvě souběžná uložení téhož rozpočtu proběhnou
       * postupně. Jinak by se jejich limity kategorií smíchaly.
       */
      await lockWalletRow(tx, "budget", walletId, budgetId);

      const existingBudget = await tx.budget.findFirst({
        where: {
          id: budgetId,

          walletId,
        },

        select: {
          id: true,

          categoryLimits: { select: { categoryId: true } },
        },
      });

      if (!existingBudget) {
        throw new ActionError("Rozpočet nebyl nalezen.");
      }

      const existingCategoryIds = new Set(
        existingBudget.categoryLimits.map((limit) => limit.categoryId),
      );

      // Archivovaná kategorie smí v rozpočtu jen zůstat.
      await requireUsableCategories(
        tx,
        walletId,
        toExpenseCategoryUses(categoryLimits),
        { allowArchived: existingCategoryIds },
      );

      await tx.budgetCategoryLimit.deleteMany({ where: { budgetId } });

      return tx.budget.update({
        where: { id: existingBudget.id },

        data: {
          // Poslední úprava (NEW-8 S5); autor se nemění.
          lastEditedById: userId,
          lastEditedAt: new Date(),

          name,

          totalAmount: data.totalAmount,

          color,

          lastActivityAt: new Date(),

          categoryLimits: { create: categoryLimits },
        },
      });
    });

    revalidateBudgetViews(walletId, budget.id);
  });
}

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
 * Připne rozpočet na Přehled, nebo ho odepne (rozhodnutí 20).
 * V měsíci smí být připnutý jen jeden rozpočet: připnutí ostatní
 * rozpočty téhož měsíce odepne.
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

      /*
       * Zámek všech rozpočtů měsíce: dvě souběžná připnutí v témže
       * měsíci proběhnou po sobě a připnutý zůstane jen jeden.
       */
      await tx.$queryRaw`
        SELECT "id" FROM "Budget"
        WHERE "walletId" = ${walletId} AND "startDate" = ${budget.startDate}
        FOR UPDATE
      `;

      /*
       * Přímý SQL příkaz jako u cílů spoření: připnutí není úprava
       * rozpočtu, proto nemění čas poslední úpravy (@updatedAt).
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
 * Převod rozpočtu z minulého měsíce (NEW-5, rozhodnuto 1. 12. 2026:
 * převádí se rovnou, bez formuláře). Nový rozpočet má název, částku
 * a limity aktivních kategorií zdroje; čerpání začíná od nuly a
 * upravit ho jde jako každý jiný rozpočet. Archivované kategorie se
 * vynechají a vrátí se jejich názvy, aby na ně stránka upozornila.
 */
export async function carryOverBudget(
  walletId: string,
  sourceBudgetId: string,
  month: MonthKey,
) {
  return runAction(async () => {
    // Autor nového záznamu (NEW-8 S4).
    const { userId } = await requireWalletAccess(walletId);

    // Převod jen do měsíce z posledních 12 (rozhodnutí 33).
    const period = requireHistoryPeriod(month, { recentOnly: true });

    const previousMonthStart = monthKeyToUtcStart(shiftMonthKey(month, -1));

    const result = await runTransactionWithRetry(async (tx) => {
      /*
       * Zámek zdroje: dvojklik nebo dvě okna převedou rozpočet
       * jen jednou – druhý požadavek počká a pak už uvidí
       * převedený rozpočet se stejným názvem.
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

      /*
       * Zámek rozpočtů cílového měsíce: připnutý může být jen jeden
       * (rozhodnutí 20), stejně jako v setBudgetPinned.
       */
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

      /*
       * Bez limitů by rozpočet sledoval všechny výdaje měsíce
       * (rozhodnutí 3) – to by byl jiný rozpočet, než jaký byl.
       */
      if (item.hadCategories && Object.keys(item.categoryLimits).length === 0) {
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
          // Převedený rozpočet si nese barvu zdroje.
          color: source.color,
          startDate: period.start,
          endDate: period.endExclusive,

          // Připnutý zdroj se připne, jen když měsíc žádný připnutý nemá.
          pinned: item.pinned && !monthBudgets.some((budget) => budget.pinned),

          categoryLimits: { create: categoryLimits },
        },
        select: { id: true, pinned: true },
      });

      return { budget, skippedCategoryNames: item.skippedCategoryNames };
    });

    revalidateBudgetViews(walletId, result.budget.id);

    // Převedené připnutí se ukáže i v Nastavení peněženky (záložka Obecné).
    if (result.budget.pinned) {
      revalidatePath(`/${walletId}/nastaveni`);
    }

    return { skippedCategoryNames: result.skippedCategoryNames };
  });
}
