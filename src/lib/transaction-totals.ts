import type { TransactionKind } from "@/lib/transaction-type";

// Součet transakcí jednoho typu, jak ho vrátí databáze.
export interface TypeTotal {
  type: string;
  amount: number;
}

/** Vrátí součet daného typu, 0 když takové transakce nejsou. */
export function amountOfType(
  totals: readonly TypeTotal[],
  type: TransactionKind,
): number {
  return totals.find((total) => total.type === type)?.amount ?? 0;
}
