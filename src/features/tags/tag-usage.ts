import { pluralize } from "@/lib/formatters";

import type { TagUsageSummary } from "./types";

/**
 * Popíše, kolik transakcí štítek používá, stejně jako u kategorie.
 */
export function describeTagUsage(usage: TagUsageSummary): string {
  return usage.transactions > 0
    ? `${usage.transactions} ${pluralize(usage.transactions, "transakce", "transakce", "transakcí")}`
    : "Zatím nepoužitý";
}
