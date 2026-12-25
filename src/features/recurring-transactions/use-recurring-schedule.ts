"use client";

import { useState } from "react";

import { APP_TIME_ZONE, dateToDateOnlyInTimeZone } from "@/lib/date-only";

import {
  getMinimumEndDate,
  type RecurringScheduleValues,
} from "./recurring-schedule-form";
import type { RecurrenceFrequency, RecurringPlan } from "./types";

/**
 * Vrátí stav harmonogramu v okně pravidelné platby nebo vkladu. Nový plán
 * začíná dnes s měsíčním opakováním, nejčastějším u trvalých příkazů.
 */
export function useRecurringSchedule(saved: RecurringPlan | null) {
  const today = dateToDateOnlyInTimeZone(new Date(), APP_TIME_ZONE);
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    saved?.frequency ?? "monthly",
  );
  const [nextDate, setNextDate] = useState<string>(saved?.nextDate ?? today);
  const [endsAt, setEndsAt] = useState<string>(saved?.endsAt ?? "");
  const values: RecurringScheduleValues = { frequency, nextDate, endsAt };

  return {
    saved,
    today,
    values,
    minimumEndDate: getMinimumEndDate(saved, values),
    setFrequency,
    setNextDate,
    setEndsAt,
  };
}

export type RecurringScheduleState = ReturnType<typeof useRecurringSchedule>;
