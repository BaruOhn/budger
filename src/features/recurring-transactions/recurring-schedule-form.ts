import { isDateOnlyString, type DateOnlyString } from "@/lib/date-only";

import type {
  RecurrenceFrequency,
  RecurringPlan,
  RecurringPlanKind,
} from "./types";

// Tvary slov „platba“ a „vklad“ pro popisky a hlášky okna.
export const RECURRING_PLAN_WORDS = {
  payment: {
    first: "První platba",
    next: "Další platba",
    ofFirst: "první platby",
    ofNext: "další platby",
    beforeFirst: "první platbou",
    beforeNext: "další platbou",
  },
  deposit: {
    first: "První vklad",
    next: "Další vklad",
    ofFirst: "prvního vkladu",
    ofNext: "dalšího vkladu",
    beforeFirst: "prvním vkladem",
    beforeNext: "dalším vkladem",
  },
} satisfies Record<RecurringPlanKind, Record<string, string>>;

export type RecurringScheduleView = "frequency" | "nextDate" | "endsAt";

export const RECURRING_SCHEDULE_VIEW_TITLES: Record<
  RecurringScheduleView,
  string
> = {
  frequency: "Opakování",
  nextDate: "Vybrat datum",
  endsAt: "Vybrat datum",
};

// Prázdné datum ukončení znamená plán bez ukončení.
export interface RecurringScheduleValues {
  frequency: RecurrenceFrequency;
  nextDate: string;
  endsAt: string;
}

export interface RecurringScheduleErrors {
  nextDate?: string;
  endsAt?: string;
}

export type SavedRecurringSchedule = Pick<
  RecurringPlan,
  "frequency" | "anchorDate" | "nextDate"
>;

export type RecurringScheduleValidation =
  | { ok: true; nextDate: DateOnlyString; endsAt: DateOnlyString | null }
  | { ok: false; errors: RecurringScheduleErrors };

/**
 * Vrátí chyby formuláře bez chyb vyjmenovaných polí a bez chyby celého
 * formuláře. Když není co mazat, vrátí stejný objekt, aby React okno
 * zbytečně nevykresloval.
 */
export function clearFormErrors<TErrors extends { form?: string }>(
  errors: TErrors,
  fields: readonly (keyof TErrors)[],
): TErrors {
  if (!errors.form && fields.every((field) => !errors[field])) {
    return errors;
  }

  return {
    ...errors,
    form: undefined,
    ...Object.fromEntries(fields.map((field) => [field, undefined])),
  } as TErrors;
}

/**
 * Zjistí, jestli uživatel u uloženého plánu změnil opakování nebo další
 * termín. Jen taková změna posouvá kotvu harmonogramu.
 */
export function isScheduleChanged(
  saved: SavedRecurringSchedule | null,
  values: RecurringScheduleValues,
): boolean {
  return Boolean(
    saved &&
    (values.frequency !== saved.frequency ||
      values.nextDate !== saved.nextDate),
  );
}

/**
 * Vrátí nejdřívější povolené datum ukončení. U uloženého plánu beze změny
 * harmonogramu je to jeho první výskyt, jinak zadaný termín.
 *
 * @returns `undefined`, dokud termín není platné datum.
 */
export function getMinimumEndDate(
  saved: SavedRecurringSchedule | null,
  values: RecurringScheduleValues,
): DateOnlyString | undefined {
  if (saved && !isScheduleChanged(saved, values)) {
    return saved.anchorDate;
  }

  return isDateOnlyString(values.nextDate) ? values.nextDate : undefined;
}

/**
 * Ověří harmonogram v okně pravidelné platby nebo vkladu a vrátí hodnoty
 * k odeslání, nebo chyby polí.
 *
 * Termín v minulosti odmítneme jen u nového plánu a při změně
 * harmonogramu, uložený plán může mít dnešní termín už zpracovaný.
 */
export function validateRecurringSchedule(
  saved: SavedRecurringSchedule | null,
  values: RecurringScheduleValues,
  { kind, today }: { kind: RecurringPlanKind; today: DateOnlyString },
): RecurringScheduleValidation {
  const words = RECURRING_PLAN_WORDS[kind];
  const changed = isScheduleChanged(saved, values);
  const errors: RecurringScheduleErrors = {};
  const nextDate = isDateOnlyString(values.nextDate) ? values.nextDate : null;
  const endsAt =
    values.endsAt && isDateOnlyString(values.endsAt) ? values.endsAt : null;

  if (!nextDate) {
    errors.nextDate = `Vyber platné datum ${saved ? words.ofNext : words.ofFirst}.`;
  } else if ((!saved || changed) && nextDate < today) {
    errors.nextDate = `${saved ? words.next : words.first} nemůže být v minulosti.`;
  }

  const minimumEndDate = getMinimumEndDate(saved, values);

  if (values.endsAt && !endsAt) {
    errors.endsAt = "Vyber platné datum ukončení.";
  } else if (endsAt && minimumEndDate && endsAt < minimumEndDate) {
    errors.endsAt = `Datum ukončení nesmí být před ${changed ? words.beforeNext : words.beforeFirst}.`;
  }

  if (!nextDate || errors.nextDate || errors.endsAt) {
    return { ok: false, errors };
  }

  return { ok: true, nextDate, endsAt };
}
