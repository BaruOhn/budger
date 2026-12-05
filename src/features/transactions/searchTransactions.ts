import type { TransactionGroup, TransactionItem } from "./types";

/*
 * Hledání v Transakcích (UX2-2): v transakcích zobrazeného měsíce,
 * okamžitě při psaní a spolu s filtrem kategorií a štítků z grafu.
 * Nerozlišuje velikost písmen ani diakritiku („jidlo“ najde „Jídlo“);
 * víc slov musí sedět všechna („oběd kolegy“).
 */

// Malá písmena bez diakritiky.
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("cs");
}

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
  // Mezery v čísle („1 250“) se ignorují, slova se hledají zvlášť.
  const tokens = normalizeSearchText(query)
    .replace(/(\d)\s+(?=\d)/g, "$1")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) {
    return true;
  }

  const text = searchableText(item);

  return tokens.every((token) => text.includes(token));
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
