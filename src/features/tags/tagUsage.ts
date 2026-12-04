import { pluralize } from "@/lib/formatters";

import type { TagUsageSummary } from "./types";

/**
 * Krátký popis použití štítku v Nastavení (rozhodnuto 4. 12. 2026, N1),
 * stejně jako u kategorie.
 */
export function describeTagUsage(usage: TagUsageSummary): string {
  return usage.transactions > 0
    ? `${usage.transactions} ${pluralize(usage.transactions, "transakce", "transakce", "transakcí")}`
    : "Zatím nepoužitý";
}
