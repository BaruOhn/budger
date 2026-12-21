/*
 * Databáze řadí podle kódu znaku, takže „Dárky“ skončí až za „Drogerie“.
 * Seznamy s názvy proto řadíme až v aplikaci podle české abecedy
 * (á hned u a, „ch“ za „h“).
 */
const CZECH_COLLATOR = new Intl.Collator("cs");

/**
 * Porovná dva texty podle české abecedy, pro `Array.prototype.sort`.
 */
export function compareCzech(a: string, b: string): number {
  return CZECH_COLLATOR.compare(a, b);
}

/**
 * Vrátí nové pole seřazené podle české abecedy podle textu z `getName`.
 */
export function sortByCzechName<T>(
  items: readonly T[],
  getName: (item: T) => string,
): T[] {
  return [...items].sort((a, b) => compareCzech(getName(a), getName(b)));
}
