import { roundMoneyAmount } from "@/lib/amount";
import type { DateOnlyString } from "@/lib/date-only";
import type { MonthKey } from "@/lib/history/period";

import {
  TREND_MAX_MONTHS,
  getTrailingMonthKeys,
} from "@/features/dashboard/trend";

/*
 * Graf „Vývoj“ v detailu cíle (rozhodnutí 18 a 23, krok S2): kolik bylo
 * v cíli naspořeno na konci každého měsíce. Osa končí aktuálním
 * měsícem jako ostatní grafy po měsících; kratší období (6 měsíců)
 * se z 12 jen vybere v prohlížeči.
 */

export interface GoalHistoryMonth {
  month: MonthKey;

  // Naspořeno na konci měsíce (vklady − výběry od začátku cíle).
  saved: number;
}

export function buildGoalHistory({
  movements,
  currentMonthKey,
}: {
  // Vklady kladně, výběry záporně.
  movements: readonly { date: DateOnlyString; amount: number }[];
  currentMonthKey: MonthKey;
}): GoalHistoryMonth[] {
  const months = getTrailingMonthKeys(currentMonthKey, TREND_MAX_MONTHS);

  /*
   * Pohyby starší než osa grafu tvoří počáteční stav. Řetězce
   * YYYY-MM se dají porovnávat přímo.
   */
  let saved = movements
    .filter((movement) => movement.date.slice(0, 7) < months[0])
    .reduce((sum, movement) => sum + movement.amount, 0);

  return months.map((month) => {
    saved += movements
      .filter((movement) => movement.date.slice(0, 7) === month)
      .reduce((sum, movement) => sum + movement.amount, 0);

    return { month, saved: roundMoneyAmount(saved) };
  });
}
