"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

import { isCategoryIconId } from "@/features/categories/category-icon-preset";
import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/date-only";
import { parsePaletteColor } from "@/lib/default-colors";
import { requireHistoryPeriod } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import {
  isSavingsMovementType,
  type SavingsMovementType,
} from "@/lib/transaction-type";

import { MAX_SAVINGS_GOAL_NAME_LENGTH } from "./constants";
import { withdrawAndDeleteSavingsGoal } from "./delete-goal";
import { withSavingsGoalBalanceCheck } from "./goal-movements";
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

  if (normalized.length > MAX_SAVINGS_GOAL_NAME_LENGTH) {
    throw new ActionError(
      `Název cíle může mít maximálně ${MAX_SAVINGS_GOAL_NAME_LENGTH} znaků.`,
    );
  }

  return normalized;
}

// Klient může poslat cokoli, ikonu proto přijmeme jen ze sady a barvu z palety.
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
  if (!isMoneyAmount(amount)) {
    throw new ActionError(message);
  }
}

// Datum přijmeme jen v podporované historii, od roku 2000 po konec tohoto měsíce.
function parseContributionDate(value: DateOnlyString): Date {
  const date = dateOnlyToUtcDate(value);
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

/*
 * Vklad i výběr zapíšeme jako transakci bez kategorie navázanou na cíl.
 * Nejde o příjem ani výdaj: vklad peníze odloží stranou, výběr je vrátí
 * mezi volné peníze peněženky.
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
      createdById,
      savingsGoalId: goalId,
      type,
      amount: movement.amount,
      date: movement.date,
    },
  });
}

/**
 * Najde vklad nebo výběr peněženky. Pohyby smazaného cíle zůstávají jen
 * v historii a upravit ani smazat nejdou.
 *
 * @throws {ActionError} když pohyb není, nebo patří smazanému cíli.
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

// Vklad a výběr jsou transakce, obnovíme proto i stránky Transakce a Přehled.
function revalidateSavingsViews(walletId: string): void {
  revalidatePath(`/${walletId}`);
  revalidatePath(`/${walletId}/sporeni`, "layout");
  revalidatePath(`/${walletId}/transakce`);
}

// Autora při úpravě necháme, kdo upravil naposledy, zapíšeme pro kartu novinek.
function lastEditedBy(userId: string) {
  return { lastEditedById: userId, lastEditedAt: new Date() };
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
    const { userId } = await requireWalletAccess(walletId);
    const name = normalizeGoalName(data.name);
    const appearance = parseGoalAppearance(data);

    validatePositiveAmount(
      data.targetAmount,
      "Cílová částka musí být kladné číslo.",
    );

    const { count } = await prisma.savingsGoal.updateMany({
      where: { id: goalId, walletId, deletedAt: null },
      data: {
        ...lastEditedBy(userId),
        name,
        ...appearance,
        targetAmount: data.targetAmount,
      },
    });

    if (count === 0) {
      throw new ActionError("Cíl spoření nebyl nalezen.");
    }

    revalidateSavingsViews(walletId);
  });
}

/**
 * Smaže cíl: naspořené peníze vybere zpět a cíl skryje, vklady a výběry
 * zůstanou v historii.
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
    const { userId } = await requireWalletAccess(walletId);
    const movement = validateMovement(data, "Částka musí být kladné číslo.");

    await prisma.$transaction(async (tx) => {
      const existing = await requireMovement(tx, walletId, movementId);

      // Měníme jen částku a datum, typ pohybu po založení zůstává.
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
              ...lastEditedBy(userId),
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

      // Zůstatek kontrolujeme i při mazání, bez vkladu by pozdější výběry neměly krytí.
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
 * Připne cíl na Přehled, nebo ho odepne. V peněžence smí být připnutý
 * jen jeden cíl, připnutí proto ostatní cíle odepne.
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
      // Zamkneme všechny cíle peněženky, aby dvě souběžná připnutí nenechala připnuté dva cíle.
      await tx.$queryRaw`
        SELECT "id" FROM "SavingsGoal"
        WHERE "walletId" = ${walletId}
        FOR UPDATE
      `;

      /*
       * Připnutí měníme přímým SQL příkazem, který neposune `updatedAt`.
       * Odepnutý cíl by se jinak jako naposledy upravený hned vrátil na Přehled.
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
 * Označí splněné cíle jako oslavené: uloží jejich současnou cílovou
 * částku, takže gratulace přijde znovu až po zvýšení cíle.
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

    // Přímý SQL příkaz použijeme ze stejného důvodu jako u připnutí.
    await prisma.$executeRaw`
      UPDATE "SavingsGoal" SET "celebratedTarget" = "targetAmount"
      WHERE "walletId" = ${walletId}
        AND "deletedAt" IS NULL
        AND "id" IN (${Prisma.join(goalIds)})
    `;
  });
}
