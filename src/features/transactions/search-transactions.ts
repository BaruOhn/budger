import { matchesSearchText, normalizeSearchText } from "@/lib/search-text";

import type { TransactionGroup, TransactionItem } from "./types";

/*
 * Hledání v Transakcích (UX2-2): v transakcích zobrazeného měsíce,
 * okamžitě při psaní a spolu s filtrem kategorií a štítků z grafu.
 * Nerozlišuje velikost písmen ani diakritiku („jidlo“ najde „Jídlo“);
 * víc slov musí sedět všechna („oběd kolegy“).
 */

// Částka tak, jak ji uživatel nejspíš napíše: „1250“, „1250,5“, „1250,50“.
function amountVariants(amount: number): string[] {
  const absolute = Math.abs(amount);

  const fixed = absolute.toFixed(2).replace(".", ",");

  return [String(absolute).replace(".", ","), fixed];
}

function searchableText(item: TransactionItem): string {
  return normalizeSearchText(
    [
      item.title,
      item.note,
      item.category,
      item.savingsGoalName ?? "",
      ...amountVariants(item.rawAmount),
    ].join(" "),
  );
}

export function matchesSearch(item: TransactionItem, query: string): boolean {
  return matchesSearchText(searchableText(item), query);
}

/** Vynechá transakce, které hledání neodpovídají, i prázdné dny. */
export function searchTransactionGroups(
  groups: TransactionGroup[],
  query: string,
): TransactionGroup[] {
  if (!query.trim()) {
    return groups;
  }

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => matchesSearch(item, query)),
    }))
    .filter((group) => group.items.length > 0);
}
