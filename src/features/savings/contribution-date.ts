import {
  localDateToDateOnly,
  type DateOnlyString,
} from "@/lib/dateOnly";

import type {
  MonthKey,
} from "@/lib/history/period";

export interface ContributionDateBounds {
  min: DateOnlyString;
  max: DateOnlyString;
}

export function getContributionDateBounds(
  monthKey: MonthKey,
): ContributionDateBounds {
  const [
    yearValue,
    monthValue,
  ] = monthKey.split("-");

  const year =
    Number(yearValue);

  const month =
    Number(monthValue);

  const lastDay =
    new Date(
      Date.UTC(
        year,
        month,
        0,
      ),
    ).getUTCDate();

  return {
    min:
      `${monthKey}-01`,

    max:
      `${monthKey}-${String(
        lastDay,
      ).padStart(2, "0")}`,
  };
}

export function getDefaultContributionDate(
  monthKey: MonthKey,
): DateOnlyString {
  const today =
    localDateToDateOnly(
      new Date(),
    );

  if (
    today.slice(0, 7) ===
    monthKey
  ) {
    return today;
  }

  return `${monthKey}-01`;
}