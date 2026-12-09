import { ActionError } from "@/lib/action-result";
import { capitalizeFirstLetter } from "@/lib/formatters";

/*
 * Nabídka výběru měsíce: posledních 12 měsíců (primární pohled). Starší
 * měsíc jde otevřít z Historie (rozhodnutí 33) – stránky ho zobrazí, jen
 * v nabídce není (přidá se, když je vybraný).
 */
const HISTORY_MONTH_COUNT = 12;

/*
 * Nejstarší měsíc, který aplikace otevře: rozumná spodní mez proti
 * nesmyslným adresám (např. ?month=0001-01). Starší osobní data se
 * nepředpokládají.
 */
const EARLIEST_HISTORY_YEAR = 2000;
export const HISTORY_TIME_ZONE = "Europe/Prague";

export const HISTORY_MONTH_QUERY_PARAM = "month";

const MONTH_KEY_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export type MonthKey = string;

export interface HistoryMonthOption {
  value: MonthKey;
  label: string;
}

export interface HistoryPeriod {
  /**
   * Hodnota používaná v URL:
   * YYYY-MM
   */
  key: MonthKey;

  /**
   * První den vybraného měsíce
   * v 00:00:00 UTC.
   */
  start: Date;

  /**
   * První den následujícího měsíce
   * v 00:00:00 UTC.
   *
   * Při filtrování se používá operátor lt.
   */
  endExclusive: Date;

  label: string;
  isCurrentMonth: boolean;

  /**
   * Měsíc je mezi posledními 12 (v nabídce výběru). Starší měsíc jde
   * prohlížet i upravovat, jen nový rozpočet v něm založit nejde.
   */
  isRecent: boolean;

  /**
   * Směr do starší historie.
   */
  olderMonthKey: MonthKey | null;

  /**
   * Směr k aktuálnímu měsíci.
   */
  newerMonthKey: MonthKey | null;

  availableMonths: HistoryMonthOption[];
}

/**
 * Vrátí YYYY-MM podle UTC částí data.
 *
 * Používá se pro data uložená jako
 * měsíční hranice v databázi.
 */
export function utcDateToMonthKey(value: Date): MonthKey {
  if (Number.isNaN(value.getTime())) {
    throw new Error("Nelze určit měsíc z neplatného data.");
  }

  return formatMonthKey(value);
}

interface CalendarMonth {
  year: number;
  month: number;
}

/**
 * Bezpečně vytvoří začátek UTC měsíce.
 *
 * Nepoužíváme přímo Date.UTC(year, ...),
 * protože roky 0 až 99 mají v JavaScriptu
 * speciální historické chování.
 */
function createUtcMonthStart(year: number, month: number): Date {
  const date = new Date(0);

  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, 1);

  return date;
}

function addUtcMonths(value: Date, numberOfMonths: number): Date {
  const result = new Date(value.getTime());

  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + numberOfMonths);
  result.setUTCHours(0, 0, 0, 0);

  return result;
}

function formatMonthKey(value: Date): MonthKey {
  const year = String(value.getUTCFullYear()).padStart(4, "0");

  const month = String(value.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function formatMonthLabel(value: Date): string {
  const label = new Intl.DateTimeFormat("cs-CZ", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);

  return capitalizeFirstLetter(label);
}

/**
 * Určí aktuální kalendářní měsíc
 * v časovém pásmu aplikace.
 */
function getCurrentCalendarMonth(now: Date): CalendarMonth {
  if (Number.isNaN(now.getTime())) {
    throw new Error("Nelze určit období z neplatného data.");
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: HISTORY_TIME_ZONE,
  }).formatToParts(now);

  const yearPart = parts.find((part) => part.type === "year");

  const monthPart = parts.find((part) => part.type === "month");

  if (!yearPart || !monthPart) {
    throw new Error("Nepodařilo se určit aktuální kalendářní měsíc.");
  }

  return { year: Number(yearPart.value), month: Number(monthPart.value) };
}

function getCurrentMonthStart(now: Date): Date {
  const currentMonth = getCurrentCalendarMonth(now);

  return createUtcMonthStart(currentMonth.year, currentMonth.month);
}

function parseMonthKey(value: string): Date | null {
  const match = MONTH_KEY_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  const date = createUtcMonthStart(year, month);

  const isValid =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === 1;

  return isValid ? date : null;
}

function normalizeMonthParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function isWithinHistoryRange(
  value: Date,
  earliestMonth: Date,
  latestMonth: Date,
): boolean {
  const timestamp = value.getTime();

  return (
    timestamp >= earliestMonth.getTime() && timestamp <= latestMonth.getTime()
  );
}

// Nejstarší povolený měsíc (leden 2000).
function getEarliestMonthStart(): Date {
  return createUtcMonthStart(EARLIEST_HISTORY_YEAR, 1);
}

/**
 * Nejstarší měsíc, který stránky otevřou (YYYY-MM) – např. pro klik
 * na sloupec grafu u staršího měsíce.
 */
export const EARLIEST_HISTORY_MONTH = `${EARLIEST_HISTORY_YEAR}-01`;

/**
 * Nejstarší den, který aplikace povolí (např. datum vkladu do spoření).
 */
export const EARLIEST_HISTORY_DATE = `${EARLIEST_HISTORY_YEAR}-01-01`;

function getHistoryMonthOptions(now = new Date()): HistoryMonthOption[] {
  const currentMonthStart = getCurrentMonthStart(now);

  return Array.from({ length: HISTORY_MONTH_COUNT }, (_, index) => {
    const monthStart = addUtcMonths(currentMonthStart, -index);

    return {
      value: formatMonthKey(monthStart),
      label: formatMonthLabel(monthStart),
    };
  });
}

/**
 * Zpracuje parametr month z URL
 * a vrátí bezpečné, validované období.
 *
 * Neplatná nebo nepovolená hodnota
 * vede k aktuálnímu měsíci.
 */
export function resolveHistoryPeriod(
  rawMonth: string | string[] | undefined,
  now = new Date(),
): HistoryPeriod {
  const currentMonthStart = getCurrentMonthStart(now);

  const earliestMonthStart = getEarliestMonthStart();

  const normalizedMonth = normalizeMonthParam(rawMonth);

  const requestedMonth = normalizedMonth
    ? parseMonthKey(normalizedMonth)
    : null;

  const selectedMonthStart =
    requestedMonth &&
    isWithinHistoryRange(requestedMonth, earliestMonthStart, currentMonthStart)
      ? requestedMonth
      : currentMonthStart;

  const recentMonths = getHistoryMonthOptions(now);

  const key = formatMonthKey(selectedMonthStart);

  const isRecent = recentMonths.some((month) => month.value === key);

  /*
   * Starší vybraný měsíc se přidá na konec nabídky, aby ho výběr měsíce
   * ukázal (nadpis i zaškrtnutí) a šlo se z něj vrátit k nedávným.
   */
  const availableMonths = isRecent
    ? recentMonths
    : [
        ...recentMonths,
        { value: key, label: formatMonthLabel(selectedMonthStart) },
      ];

  const newerMonthStart = addUtcMonths(selectedMonthStart, 1);
  const olderMonthStart = addUtcMonths(selectedMonthStart, -1);

  return {
    key,
    start: selectedMonthStart,
    endExclusive: addUtcMonths(selectedMonthStart, 1),
    label: formatMonthLabel(selectedMonthStart),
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
    availableMonths,
  };
}

/**
 * Přísná varianta určená pro zapisovací operace.
 *
 * Na rozdíl od resolveHistoryPeriod neplatnou nebo nepovolenou
 * hodnotu nenahrazuje aktuálním měsícem, ale vyhodí chybu. Povolená je
 * celá historie (od roku 2000 po aktuální měsíc) – např. vklad do
 * spoření se starším datem (rozhodnutí 33). `recentOnly` omezí měsíc na
 * posledních 12 (nový rozpočet).
 */
export function requireHistoryPeriod(
  rawMonth: string,
  { recentOnly = false }: { recentOnly?: boolean } = {},
  now = new Date(),
): HistoryPeriod {
  const normalizedMonth = rawMonth.trim();

  const parsedMonth = parseMonthKey(normalizedMonth);

  if (!parsedMonth) {
    throw new ActionError("Neplatný formát měsíce. Očekáváno YYYY-MM.");
  }

  const currentMonthStart = getCurrentMonthStart(now);

  const earliestMonthStart = recentOnly
    ? addUtcMonths(currentMonthStart, -(HISTORY_MONTH_COUNT - 1))
    : getEarliestMonthStart();

  if (
    !isWithinHistoryRange(parsedMonth, earliestMonthStart, currentMonthStart)
  ) {
    throw new ActionError(
      recentOnly
        ? "Tohle jde jen v posledních 12 měsících."
        : "Vybraný měsíc není v povoleném rozsahu historie.",
    );
  }

  return resolveHistoryPeriod(normalizedMonth, now);
}
