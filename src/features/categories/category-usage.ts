import { pluralize } from "@/lib/formatters";

import type { CategoryUsageSummary } from "./types";

/**
 * Krátký popis použití kategorie v Nastavení (rozhodnuto 4. 12. 2026,
 * N1): kolik transakcí, pravidelných plateb a rozpočtů ji používá –
 * před smazáním nebo archivací je vidět, co se tím ovlivní.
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
