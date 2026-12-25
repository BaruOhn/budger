import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";
import { formatDateOnlyShort } from "@/lib/date-label";
import { utcDateToDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { lockWalletRow } from "@/lib/row-lock";

import {
  findFirstOverdrawnDate,
  type DatedSavingsMovement,
} from "./goal-balance";

/**
 * Provede změnu vkladů nebo výběrů cíle a ověří, že cíl nebude v žádném
 * dni v minusu.
 *
 * Cíl nejdřív zamkneme, takže dvě souběžné změny téhož cíle proběhnou
 * postupně a kontrola vidí výsledek té předchozí. Neúspěšná kontrola
 * vrátí celou databázovou transakci.
 *
 * @throws {ActionError} když by cíl byl v některém dni v minusu.
 */
export function withSavingsGoalBalanceCheck<T>(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalId: string,
  change: () => Promise<T>,
): Promise<T> {
  return withSavingsGoalsBalanceCheck(tx, walletId, [goalId], change);
}

/**
 * Provede změnu, která se týká více cílů najednou (import výpisu),
 * a ověří, že žádný cíl nebude v minusu.
 *
 * Cíle zamykáme vždy podle ID, aby dva souběžné požadavky nečekaly
 * jeden na druhý donekonečna. Stav kontrolujeme po celé změně, vklad
 * i výběr z téhož výpisu tak posoudíme dohromady.
 *
 * @throws {ActionError} když by některý cíl byl v minusu.
 */
export async function withSavingsGoalsBalanceCheck<T>(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalIds: readonly string[],
  change: () => Promise<T>,
): Promise<T> {
  const sortedGoalIds = Array.from(new Set(goalIds)).sort();

  for (const goalId of sortedGoalIds) {
    await lockWalletRow(tx, "savingsGoal", walletId, goalId);
  }

  const result = await change();

  if (sortedGoalIds.length === 0) {
    return result;
  }

  /*
   * Pohyby načteme celé, protože zůstatek kontrolujeme den po dni.
   * Cílů i pohybů bývá málo, dotaz tedy databázi nezatíží.
   */
  const movements = await tx.transaction.findMany({
    where: { savingsGoalId: { in: sortedGoalIds } },
    select: { savingsGoalId: true, type: true, amount: true, date: true },
  });

  const movementsByGoal = new Map<string, DatedSavingsMovement[]>();

  for (const movement of movements) {
    if (movement.savingsGoalId === null) {
      continue;
    }

    const goalMovements = movementsByGoal.get(movement.savingsGoalId) ?? [];
    goalMovements.push({
      date: utcDateToDateOnly(movement.date),
      type: movement.type,
      amount: toNumber(movement.amount),
    });

    movementsByGoal.set(movement.savingsGoalId, goalMovements);
  }

  for (const goalId of sortedGoalIds) {
    const overdrawnDate = findFirstOverdrawnDate(
      movementsByGoal.get(goalId) ?? [],
    );

    if (overdrawnDate === null) {
      continue;
    }

    const day = formatDateOnlyShort(overdrawnDate);

    // U jednoho cíle je jasné, o který jde; u importu ho pojmenujeme.
    if (sortedGoalIds.length === 1) {
      throw new ActionError(
        `Cíl by byl ${day} v minusu: výběr nesmí převýšit to, co v cíli k tomu dni bylo naspořeno. Sniž výběr nebo uprav jeho datum.`,
      );
    }

    const goal = await tx.savingsGoal.findUnique({
      where: { id: goalId },
      select: { name: true },
    });

    throw new ActionError(
      `Cíl „${goal?.name ?? goalId}“ by byl ${day} v minusu: výběr nesmí převýšit to, co v cíli k tomu dni bylo naspořeno.`,
    );
  }

  return result;
}
