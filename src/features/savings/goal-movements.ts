import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";

import { toNumber } from "@/lib/decimal";

import { lockWalletRow } from "@/lib/row-lock";

import { formatDateOnlyShort } from "@/lib/date-label";
import { utcDateToDateOnly } from "@/lib/date-only";

import {
  findFirstOverdrawnDate,
  type DatedSavingsMovement,
} from "./goal-balance";

/**
 * Provede změnu vkladů nebo výběrů cíle (vytvoření, úpravu, smazání)
 * a ověří, že cíl nebude v minusu v žádném dni: výběr nesmí převýšit
 * to, co v cíli k jeho datu bylo naspořeno.
 *
 * Cíl se nejdřív zamkne (SELECT … FOR UPDATE), takže dvě souběžné
 * změny téhož cíle proběhnou postupně a kontrola vidí výsledek té
 * předchozí. Při neúspěchu kontroly se celá databázová transakce
 * vrátí, změna se tedy neuloží.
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
 * Totéž pro změnu, která se týká více cílů najednou (import výpisu).
 *
 * Cíle se zamykají vždy ve stejném pořadí (podle ID). Dva souběžné
 * požadavky, které zamykají stejné cíle, tak nemůžou čekat jeden
 * na druhý do nekonečna (deadlock).
 *
 * Kontroluje se stav po celé změně, ne po jednotlivých řádcích:
 * výběr i vklad z téhož výpisu se posoudí dohromady.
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
   * Pohyby cílů se načtou celé (u spoření jich bývá málo), protože
   * se kontroluje zůstatek den po dni, ne jen celkový součet.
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
