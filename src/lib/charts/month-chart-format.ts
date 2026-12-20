import type { MonthKey } from "@/lib/history/period";

/*
 * Společné pro sloupcové grafy po měsících (Přehled, Transakce):
 * popisky měsíců a ztlumení neaktivních sloupců.
 */

/**
 * Popisek měsíce v češtině, např. „lis“ nebo „listopad 2026“.
 * Den se počítá v UTC stejně jako data transakcí.
 */
export function formatMonthKey(
  key: MonthKey,
  options: Intl.DateTimeFormatOptions,
): string {
  const [year, month] = key.split("-").map(Number);

  const date = new Date(Date.UTC(2000, month - 1, 1));

  date.setUTCFullYear(year);

  return new Intl.DateTimeFormat("cs-CZ", { ...options, timeZone: "UTC" })
    .format(date)
    .replace(".", "");
}

/**
 * Ztlumená barva pro sloupce mimo vybraný měsíc (alfa 66 ≈ 40 %).
 * Barvu jiného zápisu než #rrggbb vrátí beze změny.
 */
export function dimChartColor(color: string, dimmed: boolean): string {
  return dimmed && /^#[0-9a-f]{6}$/i.test(color) ? `${color}66` : color;
}
