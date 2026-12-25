import {
  APP_TIME_ZONE,
  dateToDateOnlyInTimeZone,
  type DateOnlyString,
} from "@/lib/date-only";
import {
  EARLIEST_HISTORY_DATE,
  resolveHistoryPeriod,
} from "@/lib/month-period";

export interface ContributionDateBounds {
  min: DateOnlyString;
  max: DateOnlyString;
}

/**
 * Vrátí rozsah data vkladu a výběru: celou podporovanou historii až do
 * konce aktuálního měsíce, stejně jako kontroluje server.
 *
 * Spoření nemá výběr měsíce, datum proto na jeden měsíc neomezujeme.
 */
export function getContributionDateBounds(
  now = new Date(),
): ContributionDateBounds {
  const period = resolveHistoryPeriod(undefined, now);
  const [year, month] = period.key.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    min: EARLIEST_HISTORY_DATE,
    max: `${period.key}-${String(lastDay).padStart(2, "0")}`,
  };
}

/**
 * Vrátí dnešek v časovém pásmu aplikace jako výchozí datum vkladu.
 */
export function getDefaultContributionDate(now = new Date()): DateOnlyString {
  return dateToDateOnlyInTimeZone(now, APP_TIME_ZONE);
}
