import { localDateToDateOnly, type DateOnlyString } from "@/lib/date-only";

import {
  EARLIEST_HISTORY_DATE,
  resolveHistoryPeriod,
} from "@/lib/history/period";

export interface ContributionDateBounds {
  min: DateOnlyString;
  max: DateOnlyString;
}

/**
 * Rozsah data vkladu a výběru: celá podporovaná historie (od roku 2000
 * do konce aktuálního měsíce), stejně jako kontroluje server. Dřív jen
 * 12 měsíců – starší měsíce jde od rozhodnutí 33 i upravovat.
 * Spoření nemá výběr měsíce (rozhodnutí 23), proto se datum
 * neomezuje na jeden měsíc.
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

export function getDefaultContributionDate(): DateOnlyString {
  return localDateToDateOnly(new Date());
}
