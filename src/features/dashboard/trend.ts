import { roundMoneyAmount } from "@/lib/amount";
import type { MonthKey } from "@/lib/history/period";

/*
 * Graf „Příjmy a výdaje“ na Přehledu (rozhodnutí 18): součty po
 * měsících končící aktuálním měsícem – časová osa zůstává stejná,
 * vybraný měsíc se v ní jen zvýrazní. Soubor neimportuje nic
 * serverového, proto ho může použít i komponenta v prohlížeči.
 */

// Nejdelší nabízené období; kratší (6 měsíců) se z něj jen vybere.
export const TREND_MAX_MONTHS = 12;

export const TREND_MONTH_OPTIONS = [6, 12] as const;

export type TrendMonthCount = (typeof TREND_MONTH_OPTIONS)[number];

export interface TrendMonth {
  month: MonthKey;
  income: number;
  expenses: number;

  // Příjmy − výdaje (vklady do spoření nejsou výdaj, rozhodnutí 2).
  balance: number;
}

/**
 * Výchozí období grafu: zvolený počet, ale když vybraný měsíc
 * v kratším období není (vybral ho uživatel ve výběru měsíce),
 * delší období, aby bylo jeho zvýraznění vidět.
 */
export function getEffectiveTrendMonthCount(
  months: readonly { month: MonthKey }[],
  selectedMonth: MonthKey,
  chosenCount: TrendMonthCount,
): TrendMonthCount {
  const isVisible = months
    .slice(-chosenCount)
    .some((month) => month.month === selectedMonth);

  return isVisible ? chosenCount : TREND_MAX_MONTHS;
}

export interface TrendTotalRow {
  month: MonthKey;
  type: string;
  amount: number;
}

function parseMonthKey(key: MonthKey): { year: number; month: number } {
  const [year, month] = key.split("-").map(Number);

  return { year, month };
}

function formatMonthKey(year: number, month: number): MonthKey {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

/**
 * Měsíc posunutý o `offset` měsíců (záporný posun = do minulosti).
 */
export function shiftMonthKey(key: MonthKey, offset: number): MonthKey {
  const { year, month } = parseMonthKey(key);

  // Měsíce počítané od roku 0, aby šlo snadno přecházet přes rok.
  const index = year * 12 + (month - 1) + offset;

  return formatMonthKey(Math.floor(index / 12), (index % 12) + 1);
}

/**
 * Poslední měsíc grafu po měsících (H4, rozhodnutí 33): u měsíce
 * z posledních 12 aktuální měsíc (osa se při výběru nemění, jen
 * zvýraznění), u staršího měsíce (otevřeného z Historie) vybraný měsíc –
 * graf pak ukáže 12 měsíců končících jím, v tehdejším kontextu.
 */
export function getTrendEndMonth(
  selectedMonth: MonthKey,
  currentMonth: MonthKey,
): MonthKey {
  const oldestRecent = shiftMonthKey(currentMonth, -(TREND_MAX_MONTHS - 1));

  return selectedMonth < oldestRecent ? selectedMonth : currentMonth;
}

/**
 * Posledních `count` měsíců končících měsícem `endKey`,
 * od nejstaršího (pořadí sloupců v grafu).
 */
export function getTrailingMonthKeys(
  endKey: MonthKey,
  count: number,
): MonthKey[] {
  return Array.from({ length: count }, (_, offset) =>
    shiftMonthKey(endKey, offset - (count - 1)),
  );
}

/**
 * První den měsíce v 00:00 UTC – stejně jako se ukládají
 * data transakcí (datum bez času).
 */
export function monthKeyToUtcStart(key: MonthKey): Date {
  const { year, month } = parseMonthKey(key);

  const date = new Date(Date.UTC(2000, month - 1, 1));

  date.setUTCFullYear(year);

  return date;
}

/**
 * Z řádků (měsíc, typ, součet) sestaví řadu pro graf. Měsíc bez
 * transakcí má nuly, aby v grafu nechyběl sloupec.
 */
export function buildTrendMonths(
  monthKeys: readonly MonthKey[],
  rows: readonly TrendTotalRow[],
): TrendMonth[] {
  return monthKeys.map((month) => {
    const sum = (type: string) =>
      roundMoneyAmount(
        rows
          .filter((row) => row.month === month && row.type === type)
          .reduce((total, row) => total + row.amount, 0),
      );

    const income = sum("income");
    const expenses = sum("expense");

    return {
      month,
      income,
      expenses,
      balance: roundMoneyAmount(income - expenses),
    };
  });
}
