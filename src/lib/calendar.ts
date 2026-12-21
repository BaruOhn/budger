import { dateOnlyToUtcDate, utcDateToDateOnly } from "@/lib/date-only";

/*
 * S daty pracujeme jako s řetězci YYYY-MM-DD a počítáme v UTC, aby
 * výsledek nezávisel na časovém pásmu prohlížeče. Řetězce pak porovnáváme
 * přímo (`<`, `>`), protože pořadí znaků odpovídá pořadí dnů.
 */

const DAYS_IN_WEEK = 7;

// Měsíc zabere 4–6 týdnů; zobrazíme vždy šest, aby kalendář neměnil výšku.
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

/** Posune datum o daný počet dnů (i záporný). */
export function addDays(value: string, days: number): string {
  const date = dateOnlyToUtcDate(value);

  date.setUTCDate(date.getUTCDate() + days);

  return utcDateToDateOnly(date);
}

/**
 * Posune datum o daný počet měsíců.
 *
 * Den, který v cílovém měsíci není, zkrátíme na jeho konec, aby datum
 * nepřeteklo do dalšího měsíce (31. 1. + 1 měsíc = 28. nebo 29. 2.).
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

/** Vrátí první den měsíce, do kterého datum patří. */
export function startOfMonth(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

/** Vrátí pořadí dne v týdnu od pondělí (0 = pondělí, 6 = neděle). */
export function weekdayIndex(value: string): number {
  return (dateOnlyToUtcDate(value).getUTCDay() + 6) % DAYS_IN_WEEK;
}

/**
 * Vrátí týdny pro zobrazení měsíce, od pondělí. Okraje vyplní dny
 * sousedních měsíců.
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

/** Zjistí, zda datum leží v rozsahu; chybějící hranice neomezuje. */
export function isWithinRange(
  value: string,
  min?: string,
  max?: string,
): boolean {
  return (!min || value >= min) && (!max || value <= max);
}

/** Posune datum mimo rozsah na nejbližší hranici. */
export function clampDate(value: string, min?: string, max?: string): string {
  if (min && value < min) {
    return min;
  }

  if (max && value > max) {
    return max;
  }

  return value;
}

/** Vrátí nadpis kalendáře, např. „prosinec 2026“. */
export function formatCalendarMonth(month: string): string {
  return monthFormatter.format(dateOnlyToUtcDate(startOfMonth(month)));
}

/** Vrátí celý název dne pro čtečky obrazovky („sobota 5. prosince 2026“). */
export function formatCalendarDay(value: string): string {
  return dayFormatter.format(dateOnlyToUtcDate(value));
}
