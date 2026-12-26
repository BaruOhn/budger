import { ActionError } from "@/lib/action-result";
import { APP_TIME_ZONE } from "@/lib/date-only";
import { capitalizeFirstLetter } from "@/lib/formatters";
import { formatMonthName } from "@/lib/month-format";

/*
 * Nabídka výběru měsíce má jen posledních 12 měsíců.
 * Starší měsíc jde otevřít z Historie a do nabídky se přidá, jen když je
 * vybraný.
 */

const HISTORY_MONTH_COUNT = 12;

/*
 * Spodní mez proti nesmyslným adresám (?month=0001-01); starší osobní
 * data nečekáme.
 */
export const EARLIEST_HISTORY_YEAR = 2000;

export const HISTORY_MONTH_QUERY_PARAM = "month";

const MONTH_KEY_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export type MonthKey = string;

export interface HistoryMonthOption {
  value: MonthKey;
  label: string;
}

export interface HistoryPeriod {
  key: MonthKey;

  start: Date;

  // Začátek dalšího měsíce; v dotazech ho porovnáváme přes `lt`.
  endExclusive: Date;

  label: string;
  isCurrentMonth: boolean;

  // Nový rozpočet jde založit jen v posledních 12 měsících.
  isRecent: boolean;

  // `null` na hranici povoleného rozsahu.
  olderMonthKey: MonthKey | null;
  newerMonthKey: MonthKey | null;

  availableMonths: HistoryMonthOption[];
}

export const EARLIEST_HISTORY_MONTH = `${EARLIEST_HISTORY_YEAR}-01`;

export const EARLIEST_HISTORY_DATE = `${EARLIEST_HISTORY_YEAR}-01-01`;

/** Vrátí měsíc data uloženého v databázi jako půlnoc UTC. */
export function utcDateToMonthKey(value: Date): MonthKey {
  if (Number.isNaN(value.getTime())) {
    throw new Error("Nelze určit měsíc z neplatného data.");
  }

  return formatMonthKey(value);
}

/** Vrátí první den měsíce jako půlnoc UTC, stejně jako ukládáme data transakcí. */
export function monthKeyToUtcStart(key: MonthKey): Date {
  const [year, month] = key.split("-").map(Number);
  const date = createUtcMonthStart(2000, month);

  // Roky 0–99 by `Date.UTC` posunul do 20. století, rok proto nastavíme zvlášť.
  date.setUTCFullYear(year);

  return date;
}

/** Vrátí měsíc posunutý o `offset` měsíců, záporný posun vede do minulosti. */
export function shiftMonthKey(key: MonthKey, offset: number): MonthKey {
  return formatMonthKey(addUtcMonths(monthKeyToUtcStart(key), offset));
}

/** Vrátí posledních `count` měsíců končících měsícem `endKey`, od nejstaršího. */
export function getTrailingMonthKeys(
  endKey: MonthKey,
  count: number,
): MonthKey[] {
  return Array.from({ length: count }, (_, index) =>
    shiftMonthKey(endKey, index - (count - 1)),
  );
}

function createUtcMonthStart(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 1));
}

function addUtcMonths(value: Date, numberOfMonths: number): Date {
  return createUtcMonthStart(
    value.getUTCFullYear(),
    value.getUTCMonth() + 1 + numberOfMonths,
  );
}

function formatMonthKey(value: Date): MonthKey {
  const year = String(value.getUTCFullYear()).padStart(4, "0");
  const month = String(value.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function formatMonthLabel(value: Date): string {
  return capitalizeFirstLetter(
    formatMonthName(formatMonthKey(value), { month: "long", year: "numeric" }),
  );
}

/** Vrátí aktuální měsíc v časovém pásmu aplikace. */
export function getCurrentMonthKey(now = new Date()): MonthKey {
  return formatMonthKey(getCurrentMonthStart(now));
}

function getCurrentMonthStart(now: Date): Date {
  if (Number.isNaN(now.getTime())) {
    throw new Error("Nelze určit období z neplatného data.");
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: APP_TIME_ZONE,
  }).formatToParts(now);

  const year = parts.find((part) => part.type === "year");
  const month = parts.find((part) => part.type === "month");

  if (!year || !month) {
    throw new Error("Nepodařilo se určit aktuální kalendářní měsíc.");
  }

  return createUtcMonthStart(Number(year.value), Number(month.value));
}

function parseMonthKey(value: string): Date | null {
  const match = MONTH_KEY_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const date = createUtcMonthStart(year, Number(match[2]));

  // Roky 0–99 `Date.UTC` posune do 20. století.
  return date.getUTCFullYear() === year ? date : null;
}

function isWithinRange(value: Date, earliest: Date, latest: Date): boolean {
  return (
    value.getTime() >= earliest.getTime() && value.getTime() <= latest.getTime()
  );
}

function getEarliestMonthStart(): Date {
  return createUtcMonthStart(EARLIEST_HISTORY_YEAR, 1);
}

function getRecentMonthOptions(currentMonthStart: Date): HistoryMonthOption[] {
  return Array.from({ length: HISTORY_MONTH_COUNT }, (_, index) => {
    const monthStart = addUtcMonths(currentMonthStart, -index);

    return {
      value: formatMonthKey(monthStart),
      label: formatMonthLabel(monthStart),
    };
  });
}

/**
 * Vrátí vybraný měsíc stránky podle parametru `month` z URL.
 *
 * Neplatná nebo nepovolená hodnota vede k aktuálnímu měsíci.
 */
export function resolveHistoryPeriod(
  rawMonth: string | string[] | undefined,
  now = new Date(),
): HistoryPeriod {
  const currentMonthStart = getCurrentMonthStart(now);
  const earliestMonthStart = getEarliestMonthStart();
  const monthParam = Array.isArray(rawMonth) ? rawMonth[0] : rawMonth;
  const requestedMonth = monthParam ? parseMonthKey(monthParam) : null;

  const selectedMonthStart =
    requestedMonth &&
    isWithinRange(requestedMonth, earliestMonthStart, currentMonthStart)
      ? requestedMonth
      : currentMonthStart;

  const key = formatMonthKey(selectedMonthStart);
  const label = formatMonthLabel(selectedMonthStart);
  const recentMonths = getRecentMonthOptions(currentMonthStart);
  const isRecent = recentMonths.some((month) => month.value === key);
  const newerMonthStart = addUtcMonths(selectedMonthStart, 1);
  const olderMonthStart = addUtcMonths(selectedMonthStart, -1);

  return {
    key,
    start: selectedMonthStart,
    endExclusive: newerMonthStart,
    label,
    isCurrentMonth:
      selectedMonthStart.getTime() === currentMonthStart.getTime(),
    isRecent,
    olderMonthKey:
      olderMonthStart.getTime() >= earliestMonthStart.getTime()
        ? formatMonthKey(olderMonthStart)
        : null,
    newerMonthKey:
      newerMonthStart.getTime() <= currentMonthStart.getTime()
        ? formatMonthKey(newerMonthStart)
        : null,

    // Starší vybraný měsíc musí být v nabídce, aby ho ukázala jako zvolený.
    availableMonths: isRecent
      ? recentMonths
      : [...recentMonths, { value: key, label }],
  };
}

/**
 * Ověří měsíc pro zápis a vrátí jeho období.
 *
 * @param recentOnly Povolí jen posledních 12 měsíců (nový rozpočet).
 * @throws {ActionError} Neplatný měsíc nebo měsíc mimo rozsah.
 */
export function requireHistoryPeriod(
  rawMonth: unknown,
  { recentOnly = false }: { recentOnly?: boolean } = {},
  now = new Date(),
): HistoryPeriod {
  const normalizedMonth = typeof rawMonth === "string" ? rawMonth.trim() : "";
  const parsedMonth = parseMonthKey(normalizedMonth);

  if (!parsedMonth) {
    throw new ActionError("Neplatný formát měsíce. Očekáváno YYYY-MM.");
  }

  const currentMonthStart = getCurrentMonthStart(now);

  const earliestMonthStart = recentOnly
    ? addUtcMonths(currentMonthStart, -(HISTORY_MONTH_COUNT - 1))
    : getEarliestMonthStart();

  if (!isWithinRange(parsedMonth, earliestMonthStart, currentMonthStart)) {
    throw new ActionError(
      recentOnly
        ? "Tohle jde jen v posledních 12 měsících."
        : "Vybraný měsíc není v povoleném rozsahu historie.",
    );
  }

  return resolveHistoryPeriod(normalizedMonth, now);
}
