import {
  getNextOccurrenceDate,
} from "@/features/recurring-transactions/recurrence";

import {
  dateOnlyToUtcDate,
} from "@/lib/dateOnly";

import type {
  DateOnlyString,
} from "@/lib/dateOnly";

import type {
  RepeatValue,
} from "../types";

export type ImportedRepeatValue =
  Exclude<
    RepeatValue,
    "none"
  >;

export interface ImportedRecurringSchedule {
  frequency: ImportedRepeatValue;
  anchorDate: Date;
  nextDate: Date;
}

export function getImportedRecurringSchedule(
  date: DateOnlyString,
  frequency: ImportedRepeatValue,
): ImportedRecurringSchedule {
  const anchorDate =
    dateOnlyToUtcDate(
      date,
    );

  return {
    frequency,

    anchorDate,

    /*
     * Importovaná transakce už představuje
     * výskyt v anchorDate. nextDate proto
     * musí být až následující termín.
     */
    nextDate:
      getNextOccurrenceDate({
        anchorDate,

        currentDate:
          anchorDate,

        frequency,
      }),
  };
}