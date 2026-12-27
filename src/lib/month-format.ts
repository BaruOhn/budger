import type { MonthKey } from "./month-period";

/**
 * Vrátí český název měsíce v zadaném tvaru, např. „lis“ nebo
 * „listopad 2026“.
 */
export function formatMonthName(
  key: MonthKey,
  options: Intl.DateTimeFormatOptions,
): string {
  const [year, month] = key.split("-").map(Number);

  // V UTC, aby se v pásmu západně od Greenwiche neposunul o měsíc zpět.
  return new Intl.DateTimeFormat("cs-CZ", { ...options, timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month - 1, 1)))
    .replace(".", "");
}

/** Vrátí měsíc s rokem, např. „listopad 2026“. */
export function formatMonthYear(key: MonthKey): string {
  return formatMonthName(key, { month: "long", year: "numeric" });
}

/**
 * Vrátí měsíc pro nadpis stránky („Přehled za prosinec“).
 *
 * Rok přidáme jen u jiného než aktuálního roku.
 */
export function formatMonthTitle(value: MonthKey, current: MonthKey): string {
  const name = formatMonthName(value, { month: "long" });

  return value.slice(0, 4) === current.slice(0, 4)
    ? name
    : `${name} ${value.slice(0, 4)}`;
}
