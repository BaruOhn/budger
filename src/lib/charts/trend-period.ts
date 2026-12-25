import { shiftMonthKey, type MonthKey } from "@/lib/month-period";

/*
 * Grafy po měsících načtou nejdelší nabízené období a kratší z něj vyberou
 * až v prohlížeči, přepnutí proto nic znovu nenačítá.
 */
export const TREND_MAX_MONTHS = 12;

export const TREND_MONTH_OPTIONS = [6, 12] as const;

export type TrendMonthCount = (typeof TREND_MONTH_OPTIONS)[number];

/**
 * Vrátí výchozí období grafu: zvolený počet měsíců, ale když v něm vybraný
 * měsíc chybí, nejdelší období, aby bylo zvýraznění měsíce vidět.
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

/**
 * Vrátí poslední měsíc osy grafu.
 *
 * U měsíce z posledních 12 končí osa aktuálním měsícem, aby se při výběru
 * měsíce neposouvala a měnilo se jen zvýraznění. Starší měsíc, otevřený
 * z Historie, ukážeme v jeho tehdejším kontextu, osa proto končí jím.
 */
export function getTrendEndMonth(
  selectedMonth: MonthKey,
  currentMonth: MonthKey,
): MonthKey {
  const oldestRecent = shiftMonthKey(currentMonth, -(TREND_MAX_MONTHS - 1));

  return selectedMonth < oldestRecent ? selectedMonth : currentMonth;
}
