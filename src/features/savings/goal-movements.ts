import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";

import { toNumber } from "@/lib/decimal";

import { lockWalletRow } from "@/lib/row-lock";

import { netSavedAmount } from "./goal-balance";

/**
 * Provede změnu vkladů nebo výběrů cíle (vytvoření, úpravu, smazání)
 * a ověří, že cíl nezůstane v minusu: výběry nesmí převýšit vklady.
 *
 * Cíl se nejdřív zamkne (SELECT … FOR UPDATE), takže dvě souběžné
 * změny téhož cíle proběhnou postupně a kontrola vidí výsledek té
 * předchozí. Při neúspěchu kontroly se celá databázová transakce
 * vrátí, změna se tedy neuloží.
 */
export async function withSavingsGoalBalanceCheck<T>(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalId: string,
  change: () => Promise<T>,
): Promise<T> {
  await lockWalletRow(tx, "savingsGoal", walletId, goalId);

  const result = await change();

  const totals = await tx.transaction.groupBy({
    by: ["type"],

    where: { savingsGoalId: goalId },

    _sum: { amount: true },
  });

  const saved = netSavedAmount(
    totals.map((row) => ({
      type: row.type,
      amount: toNumber(row._sum.amount),
    })),
  );

  if (saved < 0) {
    throw new ActionError(
      "Výběry z cíle by převýšily naspořenou částku. Snižte výběr, nebo nejdřív upravte výběry cíle.",
    );
  }

  return result;
}
