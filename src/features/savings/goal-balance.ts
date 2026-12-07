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

export interface DatedSavingsMovement extends SavingsMovementTotal {
  // Den pohybu jako YYYY-MM-DD.
  date: string;
}

/**
 * První den, na jehož konci by cíl byl v minusu, jinak null.
 *
 * Nestačí, aby výběry celkem nepřevýšily vklady: výběr ze spořicího
 * účtu jde až z peněz, které tam k tomu dni už jsou. Výběr datovaný
 * před vkladem by cíl na čas poslal do minusu (graf, odhad splnění).
 *
 * Pořadí pohybů v rámci jednoho dne neznáme, proto se posuzuje stav
 * na konci dne – vklad a výběr téhož dne se vzájemně vyrovnají.
 */
export function findFirstOverdrawnDate(
  movements: readonly DatedSavingsMovement[],
): string | null {
  const byDay = new Map<string, SavingsMovementTotal[]>();

  for (const movement of movements) {
    const dayMovements = byDay.get(movement.date) ?? [];

    dayMovements.push(movement);

    byDay.set(movement.date, dayMovements);
  }

  let balance = 0;

  // Data YYYY-MM-DD jdou řadit jako text.
  for (const day of [...byDay.keys()].sort()) {
    balance = roundMoneyAmount(balance + netSavedAmount(byDay.get(day) ?? []));

    if (balance < 0) {
      return day;
    }
  }

  return null;
}

/**
 * Kolik se v daném měsíci odložilo do spoření: vklady − výběry
 * s datem v měsíci (`monthKey` je YYYY-MM, `amount` se znaménkem:
 * vklad kladně, výběr záporně). Záporné číslo = víc se vybralo.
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
 * Zda splněný cíl čeká na gratulaci (SAV-9): naspořeno je aspoň
 * tolik, kolik je cílová částka, a gratulace zatím nebyla k této ani
 * vyšší cílové částce (`celebratedTarget`). Nezáleží na tom, jak se
 * cíl splnil – vkladem v okně, importem, pravidelným vkladem, snížením
 * cíle nebo smazáním výběru.
 *
 * Výběr a vrácení peněz gratulaci neopakuje; zvýšený a znovu splněný
 * cíl ji dostane.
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
