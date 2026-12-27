import { roundMoneyAmount } from "@/lib/amount";
import { isSavingsMovementType, signedForGoal } from "@/lib/transaction-type";

export interface SavingsMovementTotal {
  // Jiné typy než `deposit` a `withdrawal` přeskočíme.
  type: string;
  amount: number;
}

/**
 * Vrátí, kolik je odloženo: součet vkladů minus součet výběrů.
 */
export function netSavedAmount(
  totals: readonly SavingsMovementTotal[],
): number {
  const saved = totals.reduce(
    (sum, { type, amount }) =>
      isSavingsMovementType(type) ? sum + signedForGoal(type, amount) : sum,
    0,
  );

  return roundMoneyAmount(saved);
}

/**
 * Sečte vklady a výběry po cílech z řádků `groupBy` podle cíle a typu.
 * Cíl bez pohybů v mapě chybí.
 */
export function netSavedByGoal(
  rows: readonly (SavingsMovementTotal & { savingsGoalId: string | null })[],
): Map<string, number> {
  const rowsByGoal = Map.groupBy(rows, (row) => row.savingsGoalId);

  return new Map(
    [...rowsByGoal].flatMap(([goalId, goalRows]) =>
      goalId === null ? [] : [[goalId, netSavedAmount(goalRows)] as const],
    ),
  );
}

interface DatedSavingsMovement extends SavingsMovementTotal {
  // Den pohybu jako YYYY-MM-DD.
  date: string;
}

/**
 * Najde první den, na jehož konci by cíl byl v minusu.
 *
 * Nestačí, aby výběry celkem nepřevýšily vklady: vybrat jde jen peníze,
 * které v cíli k tomu dni už jsou. Pořadí pohybů v rámci dne neznáme,
 * proto posuzujeme stav na konci dne.
 *
 * @returns `null`, když cíl v minusu nikdy není.
 */
export function findFirstOverdrawnDate(
  movements: readonly DatedSavingsMovement[],
): string | null {
  const byDay = Map.groupBy(movements, (movement) => movement.date);
  let balance = 0;

  // Data ve tvaru YYYY-MM-DD řadíme přímo jako text.
  for (const day of [...byDay.keys()].sort()) {
    balance = roundMoneyAmount(balance + netSavedAmount(byDay.get(day) ?? []));

    if (balance < 0) {
      return day;
    }
  }

  return null;
}

/**
 * Vrátí, kolik se v měsíci `monthKey` odložilo do spoření. Částky mají
 * znaménko, vklad kladné a výběr záporné.
 *
 * @returns záporné číslo, když se v měsíci víc vybralo.
 */
export function netSavedInMonth(
  movements: readonly { date: string; amount: number }[],
  monthKey: string,
): number {
  return roundMoneyAmount(
    movements
      .filter((movement) => movement.date.startsWith(`${monthKey}-`))
      .reduce((sum, movement) => sum + movement.amount, 0),
  );
}

/**
 * Zjistí, jestli splněný cíl čeká na gratulaci: naspořeno je aspoň tolik
 * jako cílová částka a gratulace zatím nebyla k této ani vyšší částce.
 *
 * Výběr a vrácení peněz gratulaci neopakuje, zvýšený a znovu splněný cíl
 * ji dostane.
 */
export function awaitsCelebration(
  saved: number,
  targetAmount: number,
  celebratedTarget: number | null,
): boolean {
  return (
    saved >= targetAmount &&
    (celebratedTarget === null || celebratedTarget < targetAmount)
  );
}
