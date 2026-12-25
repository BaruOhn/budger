import {
  TREND_MAX_MONTHS,
  getTrailingMonthKeys,
} from "@/features/dashboard/trend";
import { roundMoneyAmount } from "@/lib/amount";
import type { DateOnlyString } from "@/lib/date-only";
import type { MonthKey } from "@/lib/month-period";

export interface GoalHistoryMonth {
  month: MonthKey;

  // Naspořeno na konci měsíce, vklady minus výběry od začátku cíle.
  saved: number;
}

/**
 * Vrátí, kolik bylo v cíli naspořeno na konci každého z posledních
 * 12 měsíců, pro graf Vývoj v detailu cíle. Kratší období vybere graf
 * až v prohlížeči.
 */
export function buildGoalHistory({
  movements,
  currentMonthKey,
}: {
  // Vklady kladně, výběry záporně.
  movements: readonly { date: DateOnlyString; amount: number }[];
  currentMonthKey: MonthKey;
}): GoalHistoryMonth[] {
  const months = getTrailingMonthKeys(currentMonthKey, TREND_MAX_MONTHS);

  // Pohyby starší než osa grafu sečteme do počátečního stavu (YYYY-MM porovnáme jako text).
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
