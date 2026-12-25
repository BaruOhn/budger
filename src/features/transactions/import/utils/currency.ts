import type { ParsedImportTransaction } from "../types";

// Aplikace eviduje částky jen v korunách.
const APP_CURRENCY = "CZK";

/**
 * Vrátí kód měny velkými písmeny.
 *
 * Export bez sloupce s měnou (nebo s prázdnou hodnotou) bereme jako
 * korunový.
 */
export function normalizeCurrency(value: string | undefined): string {
  const code = value?.trim().toUpperCase() ?? "";
  return !code || code === "KČ" ? APP_CURRENCY : code;
}

/**
 * Oddělí řádky v korunách od řádků v cizí měně, které neimportujeme
 * (kurz aplikace nepřevádí).
 */
export function splitByCurrency(rows: readonly ParsedImportTransaction[]) {
  const accepted: ParsedImportTransaction[] = [];
  const skippedCurrencies = new Set<string>();

  for (const row of rows) {
    const currency = normalizeCurrency(row.currency);

    if (currency === APP_CURRENCY) {
      accepted.push(row);
    } else {
      skippedCurrencies.add(currency);
    }
  }

  return {
    rows: accepted,
    skippedCount: rows.length - accepted.length,
    skippedCurrencies: Array.from(skippedCurrencies).sort(),
  };
}
