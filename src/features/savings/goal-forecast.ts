import { roundMoneyAmount } from "@/lib/amount";
import type { DateOnlyString } from "@/lib/date-only";
import type { MonthKey } from "@/lib/history/period";

import { shiftMonthKey } from "@/features/dashboard/trend";

/*
 * Odhad splnění cíle spoření (rozhodnutí 23): průměrně odložená částka
 * za poslední až 3 ukončené měsíce a z ní měsíc, kdy by byl cíl splněný.
 * Probíhající měsíc se do průměru nepočítá – na jeho začátku by průměr
 * zbytečně snižoval.
 */

const FORECAST_MONTH_COUNT = 3;

export interface GoalForecast {
  // Kolik zbývá naspořit; 0, když je cíl splněný.
  remaining: number;

  isReached: boolean;

  // Průměrně odloženo za měsíc (vklady − výběry); null bez odhadu.
  monthlyAverage: number | null;

  // Z kolika ukončených měsíců se průměr počítal (0–3).
  monthsUsed: number;

  // Měsíc, kdy by byl cíl splněný; null, když odhad nejde udělat.
  estimatedMonthKey: MonthKey | null;
}

export function buildGoalForecast({
  targetAmount,
  currentAmount,
  movements,
  firstMonthKey,
  currentMonthKey,
}: {
  targetAmount: number;
  currentAmount: number;

  // Vklady kladně, výběry záporně.
  movements: readonly { date: DateOnlyString; amount: number }[];

  // První měsíc cíle (založení nebo nejstarší pohyb, co je dřív).
  firstMonthKey: MonthKey;

  currentMonthKey: MonthKey;
}): GoalForecast {
  const remaining = roundMoneyAmount(targetAmount - currentAmount);

  if (remaining <= 0) {
    return {
      remaining: 0,
      isReached: true,
      monthlyAverage: null,
      monthsUsed: 0,
      estimatedMonthKey: null,
    };
  }

  /*
   * Okno = poslední 3 ukončené měsíce, ale ne před vznikem cíle.
   * Řetězce YYYY-MM se dají porovnávat přímo.
   */
  const threeMonthsAgo = shiftMonthKey(currentMonthKey, -FORECAST_MONTH_COUNT);

  const windowStart =
    firstMonthKey > threeMonthsAgo ? firstMonthKey : threeMonthsAgo;

  const monthsUsed = Array.from({ length: FORECAST_MONTH_COUNT }, (_, index) =>
    shiftMonthKey(currentMonthKey, -(index + 1)),
  ).filter((monthKey) => monthKey >= windowStart).length;

  if (monthsUsed === 0) {
    return {
      remaining,
      isReached: false,
      monthlyAverage: null,
      monthsUsed: 0,
      estimatedMonthKey: null,
    };
  }

  const savedInWindow = movements
    .filter((movement) => {
      const monthKey = movement.date.slice(0, 7);

      return monthKey >= windowStart && monthKey < currentMonthKey;
    })
    .reduce((sum, movement) => sum + movement.amount, 0);

  const monthlyAverage = roundMoneyAmount(savedInWindow / monthsUsed);

  if (monthlyAverage <= 0) {
    return {
      remaining,
      isReached: false,
      monthlyAverage: null,
      monthsUsed,
      estimatedMonthKey: null,
    };
  }

  /*
   * Odkládá se od příštího měsíce (letošní vklady už jsou v naspořené
   * částce), proto posun o počet potřebných měsíců.
   */
  return {
    remaining,
    isReached: false,
    monthlyAverage,
    monthsUsed,
    estimatedMonthKey: shiftMonthKey(
      currentMonthKey,
      Math.ceil(remaining / monthlyAverage),
    ),
  };
}

// Měsíce v 6. pádě („v lednu“); Intl nabízí jen 1. a 2. pád.
const MONTHS_LOCATIVE = [
  "lednu",
  "únoru",
  "březnu",
  "dubnu",
  "květnu",
  "červnu",
  "červenci",
  "srpnu",
  "září",
  "říjnu",
  "listopadu",
  "prosinci",
];

/**
 * Měsíc odhadu do věty, např. „v září 2027“.
 */
export function formatMonthLocative(monthKey: MonthKey): string {
  const [year, month] = monthKey.split("-").map(Number);

  return `v ${MONTHS_LOCATIVE[month - 1]} ${year}`;
}
