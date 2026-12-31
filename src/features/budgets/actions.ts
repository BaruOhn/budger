"use server";

import {
  requireUsableCategories,
  type CategoryUse,
} from "@/features/categories/usable-categories";
import { ActionError, runAction } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import {
  monthKeyToUtcStart,
  requireHistoryPeriod,
  shiftMonthKey,
  type MonthKey,
} from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { lastEditedBy } from "@/lib/record-author";
import { revalidateWallet } from "@/lib/revalidate";
import { lockWalletRow } from "@/lib/row-lock";

import { buildBudgetCarryOver, canCarryOverBudget } from "./budget-carry-over";
import { budgetTracksCategory } from "./budget-spending";
import {
  parseBudgetCategoryLimits,
  parseBudgetInput,
  type BudgetCategoryLimit,
} from "./validation";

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

// Limity rozpočtu nastavujeme jen výdajovým kategoriím.
function toExpenseCategoryUses(limits: BudgetCategoryLimit[]): CategoryUse[] {
  return limits.map((limit) => ({
    categoryId: limit.categoryId,
    type: "expense",
  }));
}

export async function createBudget(walletId: string, data: CreateBudgetInput) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const { name, totalAmount, categoryLimits, color } = parseBudgetInput(data);

    // Starší měsíce rozpočty jen ukazují, nový jde založit v posledních 12.
    const period = requireHistoryPeriod(data.month, { recentOnly: true });

    await runTransactionWithRetry(async (tx) => {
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
          totalAmount,
          color,
          startDate: period.start,
          endDate: period.endExclusive,
          categoryLimits: { create: categoryLimits },
        },
      });
    });

    revalidateWallet(walletId);
  });
}

export async function updateBudget(
  walletId: string,
  budgetId: string,
  data: BudgetInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const { name, totalAmount, categoryLimits, color } = parseBudgetInput(data);

    await runTransactionWithRetry(async (tx) => {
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
          ...lastEditedBy(userId),
          lastActivityAt: new Date(),
          name,
          totalAmount,
          color,
          categoryLimits: { create: categoryLimits },
        },
      });
    });

    revalidateWallet(walletId);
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

    if (typeof included !== "boolean") {
      throw new ActionError("Neplatná hodnota zahrnutí.");
    }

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

    revalidateWallet(walletId);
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

    revalidateWallet(walletId);
  });
}

/**
 * Připne rozpočet přihlášenému uživateli na Přehled, nebo ho odepne.
 *
 * V měsíci má každý člen nejvýš jeden připnutý rozpočet, připnutí proto
 * nahradí jeho předchozí výběr. Ostatním členům se nic nezmění.
 */
export async function setBudgetPinned(
  walletId: string,
  budgetId: string,
  pinned: boolean,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);

    if (typeof pinned !== "boolean") {
      throw new ActionError("Neplatná hodnota připnutí.");
    }

    const budget = await prisma.budget.findFirst({
      where: { id: budgetId, walletId },
      select: { id: true, startDate: true },
    });

    if (!budget) {
      throw new ActionError("Rozpočet nebyl nalezen.");
    }

    if (pinned) {
      const month = { walletId, userId, monthStart: budget.startDate };

      await prisma.pinnedBudget.upsert({
        where: { walletId_userId_monthStart: month },
        create: { ...month, budgetId: budget.id },
        update: { budgetId: budget.id },
      });
    } else {
      await prisma.pinnedBudget.deleteMany({
        where: { walletId, userId, budgetId: budget.id },
      });
    }

    revalidateWallet(walletId);
  });
}

/**
 * Převede rozpočet z minulého měsíce do vybraného měsíce s názvem,
 * částkou, barvou a limity aktivních kategorií zdroje. Čerpání začíná
 * od nuly.
 *
 * Členům, kteří měli připnutý zdroj, připneme i nový rozpočet, pokud si
 * v měsíci už nepřipnuli jiný.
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
    const previousMonthStart = monthKeyToUtcStart(
      shiftMonthKey(period.key, -1),
    );

    const skippedCategoryNames = await runTransactionWithRetry(async (tx) => {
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
          pins: { select: { userId: true } },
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

      const monthBudgets = await tx.budget.findMany({
        where: { walletId, startDate: period.start },
        select: { name: true },
      });

      const [item] = buildBudgetCarryOver(
        [
          {
            id: source.id,
            name: source.name,
            totalAmount: toNumber(source.totalAmount),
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

      const categoryLimits = parseBudgetCategoryLimits(
        item.categoryLimits,
        item.totalAmount,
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
          categoryLimits: { create: categoryLimits },
        },
        select: { id: true },
      });

      // Kdo už má v měsíci připnutý jiný rozpočet, toho `skipDuplicates` přeskočí.
      await tx.pinnedBudget.createMany({
        data: source.pins.map((pin) => ({
          walletId,
          userId: pin.userId,
          monthStart: period.start,
          budgetId: budget.id,
        })),
        skipDuplicates: true,
      });

      return item.skippedCategoryNames;
    });

    revalidateWallet(walletId);

    return { skippedCategoryNames };
  });
}
