import { formatMonthTitle } from "@/lib/month-format";
import { getCurrentMonthKey, type MonthKey } from "@/lib/month-period";

/**
 * Vrátí název rozpočtu s měsícem pro nadpis i titulek záložky
 * („Jídlo na prosinec“).
 */
export function formatBudgetTitle(name: string, monthKey: MonthKey): string {
  return `${name} na ${formatMonthTitle(monthKey, getCurrentMonthKey())}`;
}
