import { roundMoneyAmount } from "@/lib/amount";
import type { MonthKey } from "@/lib/month-period";

// Součet transakcí jednoho typu v měsíci, jak ho vrátí databáze.
export interface MonthTotalRow {
  month: MonthKey;
  type: string;
  amount: number;
}

export interface MonthTotals {
  month: MonthKey;
  income: number;
  expenses: number;

  // Příjmy minus výdaje, vklady do spoření výdaj nejsou.
  balance: number;

  // Čistě odloženo do spoření, vklady minus výběry.
  saved: number;
}

/**
 * Sestaví součty po měsících z řádků (měsíc, typ, součet).
 *
 * Měsíc bez transakcí dostane nuly, aby v grafu nechyběl sloupec a model
 * asistenta viděl i měsíce bez pohybu.
 */
export function buildMonthTotals(
  monthKeys: readonly MonthKey[],
  rows: readonly MonthTotalRow[],
): MonthTotals[] {
  return monthKeys.map((month) => {
    const sum = (type: string) =>
      roundMoneyAmount(
        rows
          .filter((row) => row.month === month && row.type === type)
          .reduce((total, row) => total + row.amount, 0),
      );
    const income = sum("income");
    const expenses = sum("expense");

    return {
      month,
      income,
      expenses,
      balance: roundMoneyAmount(income - expenses),
      saved: roundMoneyAmount(sum("deposit") - sum("withdrawal")),
    };
  });
}
