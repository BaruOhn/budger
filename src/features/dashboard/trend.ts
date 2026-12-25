import { roundMoneyAmount } from "@/lib/amount";
import type { MonthKey } from "@/lib/month-period";

export interface TrendMonth {
  month: MonthKey;
  income: number;
  expenses: number;

  // Příjmy minus výdaje, vklady do spoření výdaj nejsou.
  balance: number;
}

export interface TrendTotalRow {
  month: MonthKey;
  type: string;
  amount: number;
}

/**
 * Sestaví řadu grafu Příjmy a výdaje z řádků (měsíc, typ, součet).
 *
 * Měsíc bez transakcí dostane nuly, aby v grafu nechyběl sloupec.
 */
export function buildTrendMonths(
  monthKeys: readonly MonthKey[],
  rows: readonly TrendTotalRow[],
): TrendMonth[] {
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
    };
  });
}
