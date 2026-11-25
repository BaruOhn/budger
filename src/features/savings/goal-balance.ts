import { roundMoneyAmount } from "@/lib/amount";

export interface SavingsMovementTotal {
  // "deposit" (vklad) nebo "withdrawal" (výběr); jiné typy se ignorují.
  type: string;
  amount: number;
}

/**
 * Kolik je odloženo: součet vkladů minus součet výběrů.
 * Používá se pro naspořenou částku cíle i pro „Odloženo“ za měsíc.
 */
export function netSavedAmount(
  totals: readonly SavingsMovementTotal[],
): number {
  const saved = totals.reduce((sum, total) => {
    if (total.type === "deposit") {
      return sum + total.amount;
    }

    if (total.type === "withdrawal") {
      return sum - total.amount;
    }

    return sum;
  }, 0);

  return roundMoneyAmount(saved);
}

/**
 * Sečte vklady a výběry po cílech (vstupem jsou řádky groupBy podle
 * cíle a typu). Cíl bez pohybů v mapě chybí.
 */
export function netSavedByGoal(
  rows: readonly (SavingsMovementTotal & { savingsGoalId: string | null })[],
): Map<string, number> {
  const rowsByGoal = new Map<string, SavingsMovementTotal[]>();

  for (const row of rows) {
    if (row.savingsGoalId === null) {
      continue;
    }

    const goalRows = rowsByGoal.get(row.savingsGoalId) ?? [];

    goalRows.push(row);

    rowsByGoal.set(row.savingsGoalId, goalRows);
  }

  return new Map(
    Array.from(rowsByGoal, ([goalId, goalRows]) => [
      goalId,
      netSavedAmount(goalRows),
    ]),
  );
}
