import { matchesSearchText } from "@/features/transactions/search-transactions";

// Od kolika štítků má výběr pole Hledat; kratší seznam je vidět celý.
export const TAG_SEARCH_MIN_COUNT = 9;

/**
 * Štítky k výběru: podle abecedy a jen ty, které odpovídají hledání.
 * Řadí se tady, ne v databázi – ta neumí českou abecedu (Č až za Z).
 */
export function filterTagOptions<T extends { label: string }>(
  tags: readonly T[],
  query: string,
): T[] {
  return tags
    .filter((tag) => matchesSearchText(tag.label, query))
    .sort((a, b) => a.label.localeCompare(b.label, "cs"));
}
