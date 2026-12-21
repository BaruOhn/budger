import { sortByCzechName } from "@/lib/czech-sort";
import { matchesSearchText } from "@/lib/search-text";

// Kratší seznam je vidět celý, pole Hledat by jen zabíralo místo.
export const TAG_SEARCH_MIN_COUNT = 9;

/**
 * Vrátí štítky odpovídající hledání, seřazené podle české abecedy.
 */
export function filterTagOptions<T extends { label: string }>(
  tags: readonly T[],
  query: string,
): T[] {
  return sortByCzechName(
    tags.filter((tag) => matchesSearchText(tag.label, query)),
    (tag) => tag.label,
  );
}
