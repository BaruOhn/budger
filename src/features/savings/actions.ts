"use server";

import { Prisma } from "@prisma/client";

import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { runTransactionWithRetry } from "@/lib/prisma-transaction";

import { requireWalletAccess } from "@/lib/auth-utils";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/date-only";

import { requireHistoryPeriod } from "@/lib/history/period";

import {
  isSavingsMovementType,
  type SavingsMovementType,
} from "@/lib/transaction-type";

import { withdrawAndDeleteSavingsGoal } from "./delete-goal";
import { withSavingsGoalBalanceCheck } from "./goal-movements";

import { isCategoryIconId } from "@/features/categories/category-icon-preset";

import { parsePaletteColor } from "@/lib/default-colors";

import type {
  CreateSavingsGoalInput,
  CreateSavingsMovementInput,
  SaveSavingsContributionInput,
  UpdateSavingsGoalInput,
} from "./types";

interface MovementData {
  amount: number;
  date: Date;
}

function normalizeGoalName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new ActionError("Název cíle je povinný.");
  }

  return normalized;
}

/**
 * Ikona a barva cíle (rozhodnutí 23, S1b): ikona ze sady kategorií,
 * barva jen z palety – stejně jako u kategorie.
 */
function parseGoalAppearance(data: { icon: string; color: string }): {
  icon: string;
  color: string;
} {
  if (!isCategoryIconId(data.icon)) {
    throw new ActionError("Neplatná ikona cíle.");
  }

  return { icon: data.icon, color: parsePaletteColor(data.color) };
}

function validatePositiveAmount(amount: number, message: string): void {
  // Kladné číslo s nejvýše dvěma desetinnými místy.
  if (!isMoneyAmount(amount)) {
    throw new ActionError(message);
  }
}

function parseContributionDate(value: DateOnlyString): Date {
  /*
   * Nejprve ověříme celé kalendářní datum.
   */
  const date = dateOnlyToUtcDate(value);

  /*
   * Potom ověříme, že měsíc spadá do podporované historie (od roku
   * 2000 po aktuální měsíc; starší datum jde od rozhodnutí 33).
   */
  requireHistoryPeriod(value.slice(0, 7));

  return date;
}

function validateMovement(
  data: SaveSavingsContributionInput,
  amountMessage: string,
): MovementData {
  validatePositiveAmount(data.amount, amountMessage);

  return { amount: data.amount, date: parseContributionDate(data.date) };
}

/**
 * Vklad nebo výběr je transakce bez kategorie navázaná na cíl
 * (rozhodnutí 2). Nejde o příjem ani výdaj: vklad peníze odloží
 * stranou, výběr je vrátí mezi volné peníze peněženky.
 */
function createMovementTransaction(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalId: string,
  type: SavingsMovementType,
  movement: MovementData,
  createdById: string,
) {
  return tx.transaction.create({
    data: {
      walletId,

      // Autor (NEW-8 S4) – ve sdílené peněžence se ukáže jeho avatar.
      createdById,

      savingsGoalId: goalId,

      type,

      amount: movement.amount,

      date: movement.date,
    },
  });
}

/**
 * Najde vklad nebo výběr peněženky. Příjem ani výdaj tudy upravit
 * nebo smazat nejde, stejně jako pohyby smazaného cíle (SAV-3) –
 * ty zůstávají jen v historii.
 */
async function requireMovement(
  tx: Prisma.TransactionClient,
  walletId: string,
  movementId: string,
): Promise<{ id: string; savingsGoalId: string }> {
  const movement = await tx.transaction.findFirst({
    where: { id: movementId, walletId, savingsGoal: { deletedAt: null } },

    select: { id: true, savingsGoalId: true },
  });

  if (!movement?.savingsGoalId) {
    throw new ActionError(
      "Vklad nebo výběr nebyl nalezen nebo k němu nemáš přístup.",
    );
  }

  return { id: movement.id, savingsGoalId: movement.savingsGoalId };
}

function revalidateSavingsViews(walletId: string): void {
  /*
   * Vklad a výběr jsou transakce: ovlivní stránku spoření,
   * seznam transakcí i přehled (Odloženo a karta cíle).
   */
  revalidatePath(`/${walletId}`);

  // „layout“ obnoví i detaily cílů pod /sporeni (rozhodnutí 23).
  revalidatePath(`/${walletId}/sporeni`, "layout");

  revalidatePath(`/${walletId}/transakce`);
}

export async function createSavingsGoal(
  walletId: string,
  data: CreateSavingsGoalInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);

    const name = normalizeGoalName(data.name);

    const appearance = parseGoalAppearance(data);

    validatePositiveAmount(
      data.targetAmount,
      "Cílová částka musí být kladné číslo.",
    );

    const initialDeposit = data.initialContribution
      ? validateMovement(
          data.initialContribution,
          "Počáteční vklad musí být kladné číslo.",
        )
      : null;

    await prisma.$transaction(async (tx) => {
      const goal = await tx.savingsGoal.create({
        data: {
          walletId,
          createdById: userId,
          name,
          ...appearance,

          targetAmount: data.targetAmount,
        },

        select: { id: true },
      });

      if (initialDeposit) {
        await createMovementTransaction(
          tx,
          walletId,
          goal.id,
          "deposit",
          initialDeposit,
          userId,
        );
      }
    });

    revalidateSavingsViews(walletId);
  });
}

export async function updateSavingsGoal(
  walletId: string,
  goalId: string,
  data: UpdateSavingsGoalInput,
) {
  return runAction(async () => {
    // Kdo záznam upravuje – karta novinek (NEW-8 S5).
    const { userId } = await requireWalletAccess(walletId);

    const name = normalizeGoalName(data.name);

    const appearance = parseGoalAppearance(data);

    validatePositiveAmount(
      data.targetAmount,
      "Cílová částka musí být kladné číslo.",
    );

    const existingGoal = await prisma.savingsGoal.findFirst({
      where: { id: goalId, walletId, deletedAt: null },

      select: { id: true },
    });

    if (!existingGoal) {
      throw new ActionError("Cíl spoření nebyl nalezen.");
    }

    await prisma.savingsGoal.update({
      where: { id: existingGoal.id },

      data: {
        // Poslední úprava (NEW-8 S5); autor se nemění.
        lastEditedById: userId,
        lastEditedAt: new Date(),

        name,
        ...appearance,

        targetAmount: data.targetAmount,
      },
    });

    revalidateSavingsViews(walletId);
  });
}

/**
 * Smazání cíle (SAV-3): naspořené peníze se vyberou zpět a cíl se
 * skryje, vklady a výběry zůstanou v historii (viz `delete-goal.ts`).
 */
export async function deleteSavingsGoal(
  walletId: string,
  goalId: string,
  withdrawSaved: boolean,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);

    if (typeof withdrawSaved !== "boolean") {
      throw new ActionError("Neplatná volba výběru.");
    }

    await prisma.$transaction((tx) =>
      withdrawAndDeleteSavingsGoal(tx, walletId, goalId, withdrawSaved, userId),
    );

    revalidateSavingsViews(walletId);
  });
}

export async function createSavingsMovement(
  walletId: string,
  goalId: string,
  data: CreateSavingsMovementInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);

    if (!isSavingsMovementType(data.type)) {
      throw new ActionError("Neplatný typ pohybu spoření.");
    }

    const movement = validateMovement(
      data,
      data.type === "deposit"
        ? "Částka vkladu musí být kladné číslo."
        : "Částka výběru musí být kladné číslo.",
    );

    await prisma.$transaction(async (tx) => {
      const goal = await tx.savingsGoal.findFirst({
        where: { id: goalId, walletId, deletedAt: null },

        select: { id: true },
      });

      if (!goal) {
        throw new ActionError("Cíl nebyl nalezen.");
      }

      // Výběr nesmí převýšit naspořenou částku cíle.
      await withSavingsGoalBalanceCheck(tx, walletId, goal.id, () =>
        createMovementTransaction(
          tx,
          walletId,
          goal.id,
          data.type,
          movement,
          userId,
        ),
      );
    });

    revalidateSavingsViews(walletId);
  });
}

export async function updateSavingsMovement(
  walletId: string,
  movementId: string,
  data: SaveSavingsContributionInput,
) {
  return runAction(async () => {
    // Kdo záznam upravuje – karta novinek (NEW-8 S5).
    const { userId } = await requireWalletAccess(walletId);

    const movement = validateMovement(data, "Částka musí být kladné číslo.");

    await prisma.$transaction(async (tx) => {
      const existing = await requireMovement(tx, walletId, movementId);

      // Typ (vklad/výběr) se nemění; poznámka a štítky zůstávají.
      await withSavingsGoalBalanceCheck(
        tx,
        walletId,
        existing.savingsGoalId,
        () =>
          tx.transaction.update({
            where: { id: existing.id },

            data: {
              amount: movement.amount,
              date: movement.date,

              // Poslední úprava (NEW-8 S5); autor se nemění.
              lastEditedById: userId,
              lastEditedAt: new Date(),
            },
          }),
      );
    });

    revalidateSavingsViews(walletId);
  });
}

export async function deleteSavingsMovement(
  walletId: string,
  movementId: string,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    await prisma.$transaction(async (tx) => {
      const existing = await requireMovement(tx, walletId, movementId);

      // Smazání vkladu nesmí nechat výběry vyšší než vklady.
      await withSavingsGoalBalanceCheck(
        tx,
        walletId,
        existing.savingsGoalId,
        () => tx.transaction.delete({ where: { id: existing.id } }),
      );
    });

    revalidateSavingsViews(walletId);
  });
}

/**
 * Připne cíl spoření na Přehled, nebo ho odepne (rozhodnutí 20).
 * V peněžence smí být připnutý jen jeden cíl: připnutí ostatní
 * cíle odepne.
 */
export async function setSavingsGoalPinned(
  walletId: string,
  goalId: string,
  pinned: boolean,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    if (typeof pinned !== "boolean") {
      throw new ActionError("Neplatná hodnota připnutí.");
    }

    await runTransactionWithRetry(async (tx) => {
      // Zámek všech cílů peněženky: připnutý zůstane jen jeden.
      await tx.$queryRaw`
        SELECT "id" FROM "SavingsGoal"
        WHERE "walletId" = ${walletId}
        FOR UPDATE
      `;

      /*
       * Přímý SQL příkaz, ne Prisma update: ten by posunul i čas
       * poslední úpravy (@updatedAt) a odepnutý cíl by se jako
       * „naposledy upravený“ hned vrátil na Přehled. Připnutí
       * úprava cíle není. Hodnoty jdou do dotazu jako parametry.
       */
      const count = await tx.$executeRaw`
        UPDATE "SavingsGoal" SET "pinned" = ${pinned}
        WHERE "id" = ${goalId} AND "walletId" = ${walletId}
          AND "deletedAt" IS NULL
      `;

      if (count === 0) {
        throw new ActionError("Cíl spoření nebyl nalezen.");
      }

      if (pinned) {
        await tx.$executeRaw`
          UPDATE "SavingsGoal" SET "pinned" = false
          WHERE "walletId" = ${walletId} AND "pinned" AND "id" <> ${goalId}
        `;
      }
    });

    revalidateSavingsViews(walletId);

    revalidatePath(`/${walletId}/nastaveni`);
  });
}

/**
 * Označí splněné cíle jako oslavené (SAV-9): uloží jejich současnou
 * cílovou částku, takže gratulace přijde znovu až po zvýšení cíle.
 * Volá se po zavření gratulace.
 */
export async function markGoalsCelebrated(walletId: string, goalIds: string[]) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    if (
      !Array.isArray(goalIds) ||
      goalIds.length === 0 ||
      !goalIds.every((id) => typeof id === "string")
    ) {
      throw new ActionError("Neplatný seznam cílů.");
    }

    /*
     * Přímý SQL příkaz: cílová částka se zkopíruje v databázi a Prisma
     * update by navíc posunul čas poslední úpravy, podle kterého se
     * vybírá cíl na Přehled (stejně jako u připnutí).
     */
    await prisma.$executeRaw`
      UPDATE "SavingsGoal" SET "celebratedTarget" = "targetAmount"
      WHERE "walletId" = ${walletId}
        AND "deletedAt" IS NULL
        AND "id" IN (${Prisma.join(goalIds)})
    `;
  });
}
