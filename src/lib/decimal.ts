import type { Prisma } from "@prisma/client";

/**
 * Převede částku z databáze na číslo.
 *
 * Prisma vrací sloupce Decimal jako objekt, který nejde sčítat operátorem
 * `+` ani předat komponentě v prohlížeči, proto ho hned po načtení
 * převádíme.
 *
 * @returns 0 pro `null` a `undefined` (např. součet prázdné množiny).
 */
export function toNumber(value: Prisma.Decimal | null | undefined): number {
  return value ? value.toNumber() : 0;
}

/** Převede sloupec `amount` na číslo ve všech řádcích výsledku dotazu. */
export function withNumberAmounts<T extends { amount: Prisma.Decimal }>(
  rows: T[],
): (Omit<T, "amount"> & { amount: number })[] {
  return rows.map((row) => ({ ...row, amount: toNumber(row.amount) }));
}
