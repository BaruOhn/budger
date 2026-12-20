import { getFirstOccurrenceAfter } from "@/features/recurring-transactions/recurrence";

import { dateOnlyToUtcDate } from "@/lib/date-only";

import type { DateOnlyString } from "@/lib/date-only";

import type { RepeatValue } from "../types";

export type ImportedRepeatValue = Exclude<RepeatValue, "none">;

export interface ImportedRecurringSchedule {
  frequency: ImportedRepeatValue;
  anchorDate: Date;
  nextDate: Date;
}

export function getImportedRecurringSchedule(
  date: DateOnlyString,
  frequency: ImportedRepeatValue,
  today: DateOnlyString,
): ImportedRecurringSchedule {
  const anchorDate = dateOnlyToUtcDate(date);

  return {
    frequency,

    anchorDate,

    /*
     * Importovaná transakce už představuje výskyt v anchorDate.
     * Termíny mezi ní a dneškem mohou být ve stejném výpisu jako
     * samostatné řádky – plán proto pokračuje až po dnešku,
     * aby nevznikly duplicity.
     */
    nextDate: getFirstOccurrenceAfter({
      anchorDate,

      frequency,

      afterDate: dateOnlyToUtcDate(today),
    }),
  };
}
