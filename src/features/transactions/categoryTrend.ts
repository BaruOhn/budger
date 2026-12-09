import { roundMoneyAmount } from "@/lib/amount";
import type { MonthKey } from "@/lib/history/period";
import { isTransactionType } from "@/lib/transaction-type";

import type { TransactionType } from "./types";

/*
 * Graf útraty vybraných kategorií po měsících na stránce Transakce
 * (rozhodnutí 18). Soubor neimportuje nic serverového, proto ho
 * používá server action i komponenta v prohlížeči.
 */

// Horní mez výběru – víc kategorií ani štítků peněženka běžně nemá.
const MAX_SELECTED_IDS = 100;

export interface CategoryTrendInput {
  type: TransactionType;
  categoryIds: string[];

  // Prázdný seznam = bez filtru štítků.
  tagIds: string[];

  /*
   * Měsíc zobrazený na stránce (YYYY-MM). U měsíce staršího než 12
   * měsíců graf končí jím (H4), jinak aktuálním měsícem. Ověří server.
   */
  endMonth?: string;
}

export interface CategoryTrendRow {
  month: MonthKey;
  categoryId: string;
  amount: number;
}

export interface CategoryTrendCategory {
  id: string;
  name: string;
  color: string;
}

export interface CategoryTrendSeries extends CategoryTrendCategory {
  // Částky po měsících ve stejném pořadí jako `months`.
  amounts: number[];
}

export interface CategoryTrend {
  // Od nejstaršího měsíce, poslední je aktuální měsíc.
  months: MonthKey[];
  series: CategoryTrendSeries[];
}

function parseIdList(value: unknown): string[] | null {
  if (
    !Array.isArray(value) ||
    value.length > MAX_SELECTED_IDS ||
    !value.every((id) => typeof id === "string" && id.length > 0)
  ) {
    return null;
  }

  // Duplicity nevadí, ale do dotazu je posílat nemá smysl.
  return [...new Set(value as string[])];
}

/**
 * Ověří vstup server action – přichází z prohlížeče, takže mu
 * nelze věřit ani typově. Vrací null, když je neplatný.
 */
export function parseCategoryTrendInput(
  input: unknown,
): CategoryTrendInput | null {
  if (typeof input !== "object" || input === null) {
    return null;
  }

  const { type, categoryIds, tagIds, endMonth } = input as Record<
    string,
    unknown
  >;

  const parsedCategoryIds = parseIdList(categoryIds);
  const parsedTagIds = parseIdList(tagIds);

  if (
    !isTransactionType(type) ||
    !parsedCategoryIds ||
    parsedCategoryIds.length === 0 ||
    !parsedTagIds
  ) {
    return null;
  }

  return {
    type,
    categoryIds: parsedCategoryIds,
    tagIds: parsedTagIds,
    // Jen text; platnost měsíce ověří `resolveHistoryPeriod` v dotazu.
    ...(typeof endMonth === "string" ? { endMonth } : {}),
  };
}

/**
 * Z řádků (měsíc, kategorie, součet) sestaví řady pro skládaný
 * sloupcový graf. Měsíc bez útraty má nulu, aby v grafu nechyběl.
 * Kategorie s největší útratou je první (dole ve sloupci).
 */
export function buildCategoryTrend(
  monthKeys: readonly MonthKey[],
  categories: readonly CategoryTrendCategory[],
  rows: readonly CategoryTrendRow[],
): CategoryTrend {
  const series = categories.map((category) => ({
    ...category,
    amounts: monthKeys.map((month) =>
      roundMoneyAmount(
        rows
          .filter(
            (row) => row.month === month && row.categoryId === category.id,
          )
          .reduce((total, row) => total + row.amount, 0),
      ),
    ),
  }));

  const sumOf = (amounts: number[]) =>
    amounts.reduce((total, amount) => total + amount, 0);

  return {
    months: [...monthKeys],
    series: series.sort(
      (a, b) =>
        sumOf(b.amounts) - sumOf(a.amounts) ||
        a.name.localeCompare(b.name, "cs"),
    ),
  };
}
