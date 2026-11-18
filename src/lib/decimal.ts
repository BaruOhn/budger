import type { Prisma } from "@prisma/client";

/**
 * Převede částku z databáze na obyčejné číslo.
 *
 * Sloupce s částkami mají typ Decimal(12,2). Prisma je vrací jako objekt
 * `Decimal`, který nejde sčítat operátorem `+`, porovnávat ani poslat
 * do komponenty v prohlížeči. Proto se převádí hned po načtení z databáze
 * a zbytek aplikace pracuje s čísly v korunách.
 *
 * Převod je bezeztrátový: částky mají nejvýše dvě desetinná místa a jsou
 * hluboko pod hranicí, kde číslo v JavaScriptu ztrácí přesnost.
 *
 * `null` a `undefined` (např. součet nad prázdnou množinou) vrací 0.
 */
export function toNumber(value: Prisma.Decimal | null | undefined): number {
  return value ? value.toNumber() : 0;
}

/**
 * Převede sloupec `amount` na číslo ve všech načtených řádcích.
 * Hodí se tam, kde se s řádky dál počítá (součty, filtrování).
 */
export function withNumberAmounts<T extends { amount: Prisma.Decimal }>(
  rows: T[],
): (Omit<T, "amount"> & { amount: number })[] {
  return rows.map((row) => ({ ...row, amount: toNumber(row.amount) }));
}
