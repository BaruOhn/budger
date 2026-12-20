import { ActionError } from "@/lib/action-result";

import {
  dateOnlyToUtcDate,
  utcDateToDateOnly,
  type DateOnlyString,
} from "@/lib/date-only";

import type { RecurrenceFrequency } from "./types";

const DEFAULT_MAX_OCCURRENCES = 10_000;

interface GetNextOccurrenceDateInput {
  anchorDate: Date;
  currentDate: Date;
  frequency: RecurrenceFrequency;
}

interface GetNextOccurrenceDateOnlyInput {
  anchorDate: DateOnlyString;
  currentDate: DateOnlyString;
  frequency: RecurrenceFrequency;
}

interface GetDueOccurrenceScheduleInput {
  anchorDate: Date;
  nextDate: Date;
  frequency: RecurrenceFrequency;

  /**
   * Poslední den, který se má v tomto
   * běhu zpracovat. Je zahrnutý.
   */
  throughDate: Date;

  /**
   * Poslední povolený výskyt plánu.
   * Je rovněž zahrnutý.
   */
  endsAt?: Date | null;

  /**
   * Bezpečnostní ochrana proti poškozeným
   * nebo extrémně starým plánům.
   */
  maxOccurrences?: number;
}

export interface DueOccurrenceSchedule {
  /**
   * Všechny dosud nezpracované výskyty,
   * které jsou splatné do throughDate.
   */
  dueDates: Date[];

  /**
   * První dosud nezpracovaný výskyt
   * po dokončení tohoto běhu.
   */
  nextDate: Date;

  /**
   * Plán již nemá žádný povolený
   * výskyt vzhledem k endsAt.
   */
  hasEnded: boolean;
}

/*
 * Záznam (ne pole) hlídá úplnost: když do typu RecurrenceFrequency
 * přibude hodnota, TypeScript ohlásí, že tady chybí.
 */
const RECURRENCE_FREQUENCIES: Record<RecurrenceFrequency, true> = {
  daily: true,
  weekly: true,
  monthly: true,
  yearly: true,
};

export function isRecurrenceFrequency(
  value: unknown,
): value is RecurrenceFrequency {
  return (
    typeof value === "string" && Object.hasOwn(RECURRENCE_FREQUENCIES, value)
  );
}

/**
 * Ověří frekvenci z databáze (ukládá se jako text) nebo z formuláře.
 */
export function parseRecurrenceFrequency(value: unknown): RecurrenceFrequency {
  if (isRecurrenceFrequency(value)) {
    return value;
  }

  throw new ActionError(
    `Neplatná frekvence pravidelné platby: ${String(value)}.`,
  );
}

function normalizeUtcDateOnly(value: Date): Date {
  if (Number.isNaN(value.getTime())) {
    throw new Error("Nelze pracovat s neplatným datem.");
  }

  return dateOnlyToUtcDate(utcDateToDateOnly(value));
}

function addUtcDays(value: Date, numberOfDays: number): Date {
  return new Date(
    Date.UTC(
      value.getUTCFullYear(),
      value.getUTCMonth(),
      value.getUTCDate() + numberOfDays,
    ),
  );
}

/**
 * Vytvoří datum v požadovaném měsíci.
 *
 * Pokud požadovaný den v měsíci
 * neexistuje, použije poslední den měsíce.
 */
function createClampedUtcDate(
  year: number,
  monthIndex: number,
  requestedDay: number,
): Date {
  /*
   * Nejprve normalizujeme rok a měsíc.
   * monthIndex může být například 12,
   * což znamená leden následujícího roku.
   */
  const firstDayOfTargetMonth = new Date(Date.UTC(year, monthIndex, 1));

  const targetYear = firstDayOfTargetMonth.getUTCFullYear();

  const targetMonth = firstDayOfTargetMonth.getUTCMonth();

  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();

  const day = Math.min(requestedDay, lastDayOfTargetMonth);

  return new Date(Date.UTC(targetYear, targetMonth, day));
}

/**
 * Vypočítá výskyt bezprostředně následující
 * po currentDate.
 *
 * anchorDate zachovává původní den pravidla.
 */
export function getNextOccurrenceDate({
  anchorDate,
  currentDate,
  frequency,
}: GetNextOccurrenceDateInput): Date {
  const normalizedAnchorDate = normalizeUtcDateOnly(anchorDate);

  const normalizedCurrentDate = normalizeUtcDateOnly(currentDate);

  if (normalizedCurrentDate < normalizedAnchorDate) {
    throw new Error("Aktuální výskyt nemůže být před počátečním datem plánu.");
  }

  let nextDate: Date;

  switch (frequency) {
    case "daily": {
      nextDate = addUtcDays(normalizedCurrentDate, 1);

      break;
    }

    case "weekly": {
      nextDate = addUtcDays(normalizedCurrentDate, 7);

      break;
    }

    case "monthly": {
      nextDate = createClampedUtcDate(
        normalizedCurrentDate.getUTCFullYear(),

        normalizedCurrentDate.getUTCMonth() + 1,

        normalizedAnchorDate.getUTCDate(),
      );

      break;
    }

    case "yearly": {
      nextDate = createClampedUtcDate(
        normalizedCurrentDate.getUTCFullYear() + 1,

        normalizedAnchorDate.getUTCMonth(),

        normalizedAnchorDate.getUTCDate(),
      );

      break;
    }

    default: {
      const unreachable: never = frequency;

      throw new Error(`Nepodporovaná frekvence: ${String(unreachable)}`);
    }
  }

  if (nextDate <= normalizedCurrentDate) {
    throw new Error("Další výskyt musí být později než aktuální výskyt.");
  }

  return nextDate;
}

/**
 * Vrátí první výskyt plánu, který následuje po kotvě
 * a zároveň připadá až po afterDate.
 *
 * Kotva je výskyt, který už existuje (např. importovaná
 * transakce), proto se nikdy nevrátí.
 */
export function getFirstOccurrenceAfter({
  anchorDate,
  frequency,
  afterDate,
}: {
  anchorDate: Date;
  frequency: RecurrenceFrequency;
  afterDate: Date;
}): Date {
  const normalizedAnchorDate = normalizeUtcDateOnly(anchorDate);

  const normalizedAfterDate = normalizeUtcDateOnly(afterDate);

  let cursor = normalizedAnchorDate;

  do {
    cursor = getNextOccurrenceDate({
      anchorDate: normalizedAnchorDate,

      currentDate: cursor,

      frequency,
    });
  } while (cursor <= normalizedAfterDate);

  return cursor;
}

/**
 * Varianta určená pro formuláře a date-only
 * vstupy ve formátu YYYY-MM-DD.
 */
export function getNextOccurrenceDateOnly({
  anchorDate,
  currentDate,
  frequency,
}: GetNextOccurrenceDateOnlyInput): DateOnlyString {
  return utcDateToDateOnly(
    getNextOccurrenceDate({
      anchorDate: dateOnlyToUtcDate(anchorDate),

      currentDate: dateOnlyToUtcDate(currentDate),

      frequency,
    }),
  );
}

/**
 * Vrátí všechny splatné výskyty jednoho
 * plánu až do zadaného dne.
 *
 * Právě tuto funkci později použije cron
 * i login catch-up.
 */
export function getDueOccurrenceSchedule({
  anchorDate,
  nextDate,
  frequency,
  throughDate,
  endsAt = null,
  maxOccurrences = DEFAULT_MAX_OCCURRENCES,
}: GetDueOccurrenceScheduleInput): DueOccurrenceSchedule {
  if (!Number.isInteger(maxOccurrences) || maxOccurrences <= 0) {
    throw new Error("Maximální počet výskytů musí být kladné celé číslo.");
  }

  const normalizedAnchorDate = normalizeUtcDateOnly(anchorDate);

  let cursor = normalizeUtcDateOnly(nextDate);

  const normalizedThroughDate = normalizeUtcDateOnly(throughDate);

  const normalizedEndsAt = endsAt ? normalizeUtcDateOnly(endsAt) : null;

  if (cursor < normalizedAnchorDate) {
    throw new Error("Příští výskyt nemůže být před počátečním datem plánu.");
  }

  if (normalizedEndsAt && normalizedEndsAt < normalizedAnchorDate) {
    throw new Error("Datum ukončení nemůže být před počátečním datem plánu.");
  }

  const effectiveEndDate =
    normalizedEndsAt && normalizedEndsAt < normalizedThroughDate
      ? normalizedEndsAt
      : normalizedThroughDate;

  const dueDates: Date[] = [];

  while (cursor <= effectiveEndDate) {
    if (dueDates.length >= maxOccurrences) {
      throw new Error(
        `Plán překročil maximální počet ${maxOccurrences} výskytů v jednom běhu.`,
      );
    }

    dueDates.push(cursor);

    cursor = getNextOccurrenceDate({
      anchorDate: normalizedAnchorDate,

      currentDate: cursor,

      frequency,
    });
  }

  return {
    dueDates,

    nextDate: cursor,

    hasEnded: normalizedEndsAt !== null && cursor > normalizedEndsAt,
  };
}
