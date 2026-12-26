import {
  APP_TIME_ZONE,
  dateToDateOnlyInTimeZone,
  type DateOnlyString,
} from "@/lib/date-only";

/**
 * Vrátí dnešek v časovém pásmu aplikace jako výchozí datum vkladu.
 */
export function getDefaultContributionDate(now = new Date()): DateOnlyString {
  return dateToDateOnlyInTimeZone(now, APP_TIME_ZONE);
}
