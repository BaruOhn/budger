import { localDateToDateOnly, type DateOnlyString } from "@/lib/dateOnly";

import { resolveHistoryPeriod } from "@/lib/history/period";

export interface ContributionDateBounds {
  min: DateOnlyString;
  max: DateOnlyString;
}

/**
 * Rozsah data vkladu a výběru: celá podporovaná historie (12 měsíců
 * do konce aktuálního měsíce), stejně jako kontroluje server.
 * Spoření nemá výběr měsíce (rozhodnutí 23), proto se datum
 * neomezuje na jeden měsíc.
 */
export function getContributionDateBounds(
  now = new Date(),
): ContributionDateBounds {
  const period = resolveHistoryPeriod(undefined, now);

  // Měsíce jsou seřazené od aktuálního po nejstarší.
  const oldestMonthKey = period.availableMonths.at(-1)?.value ?? period.key;

  const [year, month] = period.key.split("-").map(Number);

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    min: `${oldestMonthKey}-01`,

    max: `${period.key}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function getDefaultContributionDate(): DateOnlyString {
  return localDateToDateOnly(new Date());
}
