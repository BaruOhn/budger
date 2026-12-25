/*
 * Termíny počítáme v UTC půlnoci, aby přechod na letní čas neposunul
 * datum o den.
 */
import { ActionError } from "@/lib/action-result";
import { dateOnlyToUtcDate, utcDateToDateOnly } from "@/lib/date-only";

import type { RecurrenceFrequency } from "./types";

// Pojistka proti poškozeným nebo velmi starým plánům.
const DEFAULT_MAX_OCCURRENCES = 10_000;

interface GetDueOccurrenceScheduleInput {
  anchorDate: Date;
  nextDate: Date;
  frequency: RecurrenceFrequency;

  // Poslední zpracovaný den včetně.
  throughDate: Date;

  // Poslední povolený výskyt plánu včetně.
  endsAt?: Date | null;
  maxOccurrences?: number;
}

export interface DueOccurrenceSchedule {
  // Nezpracované výskyty splatné do `throughDate`.
  dueDates: Date[];

  // První nezpracovaný výskyt po tomto běhu.
  nextDate: Date;

  // Plánu po `endsAt` nezbývá žádný výskyt.
  hasEnded: boolean;
}

/*
 * Záznam místo pole hlídá úplnost: když do typu `RecurrenceFrequency`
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
 * Ověří frekvenci z databáze, kde je uložená jako text, nebo z formuláře.
 *
 * @throws {ActionError} u neznámé frekvence.
 */
export function parseRecurrenceFrequency(value: unknown): RecurrenceFrequency {
  if (isRecurrenceFrequency(value)) {
    return value;
  }

  throw new ActionError(`Neplatná frekvence opakování: ${String(value)}.`);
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
 * Vytvoří datum v zadaném měsíci. Den, který v měsíci není, nahradí
 * posledním dnem měsíce (31. → 30. dubna).
 */
function createClampedUtcDate(
  year: number,
  monthIndex: number,
  requestedDay: number,
): Date {
  // Měsíc 12 znamená leden dalšího roku, proto rok a měsíc nejdřív srovnáme.
  const firstDayOfTargetMonth = new Date(Date.UTC(year, monthIndex, 1));
  const targetYear = firstDayOfTargetMonth.getUTCFullYear();
  const targetMonth = firstDayOfTargetMonth.getUTCMonth();
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();

  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      Math.min(requestedDay, lastDayOfTargetMonth),
    ),
  );
}

/**
 * Vrátí výskyt, který následuje hned po `currentDate`.
 *
 * Den měsíce bereme z kotvy, ne z `currentDate`, takže platba od 31. se
 * po zkráceném únoru vrátí na 31. března.
 */
export function getNextOccurrenceDate({
  anchorDate,
  currentDate,
  frequency,
}: {
  anchorDate: Date;
  currentDate: Date;
  frequency: RecurrenceFrequency;
}): Date {
  const normalizedAnchorDate = normalizeUtcDateOnly(anchorDate);
  const normalizedCurrentDate = normalizeUtcDateOnly(currentDate);

  if (normalizedCurrentDate < normalizedAnchorDate) {
    throw new Error("Aktuální výskyt nemůže být před počátečním datem plánu.");
  }

  let nextDate: Date;

  switch (frequency) {
    case "daily":
      nextDate = addUtcDays(normalizedCurrentDate, 1);
      break;

    case "weekly":
      nextDate = addUtcDays(normalizedCurrentDate, 7);
      break;

    case "monthly":
      nextDate = createClampedUtcDate(
        normalizedCurrentDate.getUTCFullYear(),
        normalizedCurrentDate.getUTCMonth() + 1,
        normalizedAnchorDate.getUTCDate(),
      );
      break;

    case "yearly":
      nextDate = createClampedUtcDate(
        normalizedCurrentDate.getUTCFullYear() + 1,
        normalizedAnchorDate.getUTCMonth(),
        normalizedAnchorDate.getUTCDate(),
      );
      break;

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
 * Vrátí první výskyt po kotvě, který zároveň připadá až po `afterDate`.
 *
 * Kotva je výskyt, který už existuje (např. importovaná transakce),
 * proto ji funkce nikdy nevrátí.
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
 * Vrátí splatné výskyty jednoho plánu do zadaného dne a termín, kterým
 * plán pokračuje.
 *
 * @throws {Error} u poškozeného plánu (termín před kotvou) nebo při
 *   překročení `maxOccurrences`.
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
  const normalizedThroughDate = normalizeUtcDateOnly(throughDate);
  const normalizedEndsAt = endsAt ? normalizeUtcDateOnly(endsAt) : null;
  let cursor = normalizeUtcDateOnly(nextDate);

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
