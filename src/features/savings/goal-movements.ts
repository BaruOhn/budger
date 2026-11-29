import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";

import { toNumber } from "@/lib/decimal";

import { lockWalletRow } from "@/lib/row-lock";

import { netSavedByGoal } from "./goal-balance";

/**
 * Provede změnu vkladů nebo výběrů cíle (vytvoření, úpravu, smazání)
 * a ověří, že cíl nezůstane v minusu: výběry nesmí převýšit vklady.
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

  const totals = await tx.transaction.groupBy({
    by: ["savingsGoalId", "type"],

    where: { savingsGoalId: { in: sortedGoalIds } },

    _sum: { amount: true },
  });

  const savedByGoal = netSavedByGoal(
    totals.map((row) => ({
      savingsGoalId: row.savingsGoalId,
      type: row.type,
      amount: toNumber(row._sum.amount),
    })),
  );

  const overdrawnGoalId = sortedGoalIds.find(
    (goalId) => (savedByGoal.get(goalId) ?? 0) < 0,
  );

  if (overdrawnGoalId === undefined) {
    return result;
  }

  // U jednoho cíle je jasné, o který jde; u importu ho pojmenujeme.
  if (sortedGoalIds.length === 1) {
    throw new ActionError(
      "Výběry z cíle by převýšily naspořenou částku. Snižte výběr, nebo nejdřív upravte výběry cíle.",
    );
  }

  const goal = await tx.savingsGoal.findUnique({
    where: { id: overdrawnGoalId },

    select: { name: true },
  });

  throw new ActionError(
    `Výběry z cíle „${goal?.name ?? overdrawnGoalId}“ by převýšily naspořenou částku.`,
  );
}
