import type { MonthKey } from "./period";

/*
 * Měsíc v nadpisu stránky (UX2-3): „Přehled za prosinec“. Název měsíce
 * je s malým písmenem jako v běžné větě; rok se přidá jen u jiného roku
 * než aktuálního („Přehled za prosinec 2025“).
 */

const monthNameFormatter = new Intl.DateTimeFormat("cs-CZ", {
  month: "long",
  timeZone: "UTC",
});

/** „prosinec“, u jiného než aktuálního roku „prosinec 2025“. */
export function formatMonthTitle(value: MonthKey, current: MonthKey): string {
  const [year, month] = value.split("-").map(Number);

  const name = monthNameFormatter.format(new Date(Date.UTC(year, month - 1)));

  return value.slice(0, 4) === current.slice(0, 4) ? name : `${name} ${year}`;
}
