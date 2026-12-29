import { roundMoneyAmount } from "@/lib/amount";
import { compareCzech } from "@/lib/czech-sort";
import type { MonthKey } from "@/lib/month-period";
import { isTransactionType } from "@/lib/transaction-type";

import type { TransactionType } from "./types";

// Víc kategorií ani štítků peněženka běžně nemá, delší výběr odmítneme.
const MAX_SELECTED_IDS = 100;

export interface CategoryTrendInput {
  type: TransactionType;
  categoryIds: string[];
  // Prázdný seznam znamená bez filtru štítků.
  tagIds: string[];
  /*
   * Měsíc zobrazený na stránce. U měsíce staršího než 12 měsíců graf
   * končí jím, jinak aktuálním měsícem. Ověří server.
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
  // Od nejstaršího; poslední je aktuální měsíc, nebo starší z `endMonth`.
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
 * Ověří vstup server action; přichází z prohlížeče, takže mu nevěříme
 * ani typově.
 *
 * @returns `null`, když vstup není platný.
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
 * Sestaví z řádků (měsíc, kategorie, součet) řady pro skládaný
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
        sumOf(b.amounts) - sumOf(a.amounts) || compareCzech(a.name, b.name),
    ),
  };
}
