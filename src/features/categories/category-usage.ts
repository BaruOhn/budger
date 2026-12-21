import { pluralize } from "@/lib/formatters";

import type { CategoryUsageSummary } from "./types";

/**
 * Sestaví souhrn použití kategorie z počtů záznamů.
 *
 * Aktivní pravidelné platby jsou podmnožinou všech, proto je do součtu
 * nepřičítáme podruhé. Rozpracované importy nepočítáme: při smazání
 * se kategorie z nich jen odebere.
 */
export function toCategoryUsage(
  counts: Omit<CategoryUsageSummary, "total">,
): CategoryUsageSummary {
  return {
    ...counts,
    total:
      counts.transactions + counts.recurringTransactions + counts.budgetLimits,
  };
}

/**
 * Popíše, kolik transakcí, pravidelných plateb a rozpočtů kategorii
 * používá, aby bylo před smazáním nebo archivací vidět, co se ovlivní.
 */
export function describeCategoryUsage(usage: CategoryUsageSummary): string {
  const parts = [
    usage.transactions > 0 &&
      `${usage.transactions} ${pluralize(usage.transactions, "transakce", "transakce", "transakcí")}`,
    usage.recurringTransactions > 0 &&
      `${usage.recurringTransactions} ${pluralize(usage.recurringTransactions, "pravidelná platba", "pravidelné platby", "pravidelných plateb")}`,
    usage.budgetLimits > 0 &&
      `${usage.budgetLimits} ${pluralize(usage.budgetLimits, "rozpočet", "rozpočty", "rozpočtů")}`,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" · ") : "Zatím nepoužitá";
}
