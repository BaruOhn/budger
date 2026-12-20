import { dateOnlyToUtcDate, utcDateToDateOnly } from "@/lib/date-only";

/*
 * Výpočty pro kalendář výběru data (MOD1g). Pracuje jen s řetězci
 * YYYY-MM-DD a počítá v UTC, takže výsledek nezávisí na časovém pásmu
 * prohlížeče. Řetězce ve formátu YYYY-MM-DD se dají přímo porovnávat
 * (`<`, `>`), pořadí znaků odpovídá pořadí dnů.
 */

const DAYS_IN_WEEK = 7;

// Šest týdnů = vždy stejně vysoký kalendář (měsíc zabere 4–6 řádků).
const WEEKS_IN_GRID = 6;

export const WEEKDAY_LABELS = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];

export const WEEKDAY_NAMES = [
  "pondělí",
  "úterý",
  "středa",
  "čtvrtek",
  "pátek",
  "sobota",
  "neděle",
];

const monthFormatter = new Intl.DateTimeFormat("cs-CZ", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const dayFormatter = new Intl.DateTimeFormat("cs-CZ", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Posun o daný počet dnů (i záporný). */
export function addDays(value: string, days: number): string {
  const date = dateOnlyToUtcDate(value);

  date.setUTCDate(date.getUTCDate() + days);

  return utcDateToDateOnly(date);
}

/**
 * Posun o měsíce; den se zkrátí na konec cílového měsíce
 * (31. 1. + 1 měsíc = 28. nebo 29. 2.).
 */
export function addMonths(value: string, months: number): string {
  const date = dateOnlyToUtcDate(value);

  const day = date.getUTCDate();

  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);

  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();

  date.setUTCDate(Math.min(day, lastDay));

  return utcDateToDateOnly(date);
}

/** První den měsíce, do kterého datum patří. */
export function startOfMonth(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

/** Den v týdnu od pondělí: 0 = pondělí … 6 = neděle. */
export function weekdayIndex(value: string): number {
  return (dateOnlyToUtcDate(value).getUTCDay() + 6) % DAYS_IN_WEEK;
}

/**
 * Týdny pro zobrazení měsíce: šest řádků po sedmi dnech, týden začíná
 * pondělím. Dny sousedních měsíců vyplní okraje.
 */
export function getCalendarWeeks(month: string): string[][] {
  const first = startOfMonth(month);

  const gridStart = addDays(first, -weekdayIndex(first));

  return Array.from({ length: WEEKS_IN_GRID }, (_, week) =>
    Array.from({ length: DAYS_IN_WEEK }, (_, day) =>
      addDays(gridStart, week * DAYS_IN_WEEK + day),
    ),
  );
}

/** Leží datum v povoleném rozsahu? Hranice jsou volitelné. */
export function isWithinRange(
  value: string,
  min?: string,
  max?: string,
): boolean {
  return (!min || value >= min) && (!max || value <= max);
}

/** Přitáhne datum do povoleného rozsahu. */
export function clampDate(value: string, min?: string, max?: string): string {
  if (min && value < min) {
    return min;
  }

  if (max && value > max) {
    return max;
  }

  return value;
}

/** Nadpis kalendáře: „prosinec 2026“. */
export function formatCalendarMonth(month: string): string {
  return monthFormatter.format(dateOnlyToUtcDate(startOfMonth(month)));
}

/** Celé jméno dne pro čtečky: „sobota 5. prosince 2026“. */
export function formatCalendarDay(value: string): string {
  return dayFormatter.format(dateOnlyToUtcDate(value));
}
