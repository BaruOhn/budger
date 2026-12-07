import { roundMoneyAmount } from "@/lib/amount";
import type { MonthKey } from "@/lib/history/period";
import type { RecurrenceFrequency } from "@/features/recurring-transactions/types";

/*
 * Čisté výpočty pro kontext AI asistenta (bez databáze, testovatelné).
 * Kontext obsahuje jen agregovaná data: součty, počty a průměry,
 * žádné jednotlivé transakce.
 */

// Kolikrát za měsíc průměrně nastane platba dané frekvence.
const OCCURRENCES_PER_MONTH: Record<RecurrenceFrequency, number> = {
  daily: 365 / 12,
  weekly: 52 / 12,
  monthly: 1,
  yearly: 1 / 12,
};

/**
 * Pravidelná platba přepočtená na měsíc (týdenní 100 Kč ≈ 433 Kč).
 * Model by to počítal sám a často chybně.
 */
export function monthlyEquivalent(
  amount: number,
  frequency: RecurrenceFrequency,
): number {
  return roundMoneyAmount(amount * OCCURRENCES_PER_MONTH[frequency]);
}

export interface MonthTypeTotal {
  month: MonthKey;

  // "income", "expense", "deposit" nebo "withdrawal".
  type: string;
  amount: number;
}

export interface AssistantMonthSummary {
  month: MonthKey;
  income: number;
  expenses: number;

  // Příjmy − výdaje; spoření není výdaj (rozhodnutí 2).
  balance: number;

  // Odloženo do spoření: vklady − výběry.
  saved: number;
}

/**
 * Souhrn po měsících z řádků (měsíc, typ, součet). Měsíc bez transakcí
 * má nuly, aby model viděl i měsíce bez pohybu.
 */
export function buildMonthlyHistory(
  monthKeys: readonly MonthKey[],
  rows: readonly MonthTypeTotal[],
): AssistantMonthSummary[] {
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
