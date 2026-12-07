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

/**
 * Obsahuje text všechna slova hledání? Bez ohledu na velikost písmen
 * a diakritiku. Sdílí ho hledání v Transakcích i v kontrole importu.
 *
 * Text i dotaz se nejdřív rozloží (NFD): stejné písmeno může být
 * zapsané jako jeden znak („í“), nebo jako písmeno + čárka (typicky
 * v exportech z bank) – bez rozložení by se „Spořící“ nenašlo.
 */
export function matchesSearchText(text: string, query: string): boolean {
  // Mezery v čísle („1 250“) se ignorují, slova se hledají zvlášť.
  const tokens = normalizeSearchText(query)
    .replace(/(\d)\s+(?=\d)/g, "$1")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) {
    return true;
  }

  const normalizedText = normalizeSearchText(text);

  return tokens.every((token) => normalizedText.includes(token));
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
