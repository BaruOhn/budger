import { ActionError } from "@/lib/action-result";

/*
 * Data bez času (např. datum transakce) předáváme jako text YYYY-MM-DD
 * a v databázi ukládáme jako půlnoc UTC. Kdybychom počítali v místním
 * čase, půlnoc v Praze by v UTC byla předchozí den.
 */

/**
 * Časové pásmo, podle kterého určujeme „dnešek“ a aktuální měsíc.
 *
 * Server v kontejneru běží v UTC; bez pevného pásma bychom po půlnoci
 * v Praze ještě hodinu (v létě dvě) počítali včerejšek.
 */
export const APP_TIME_ZONE = "Europe/Prague";

export type DateOnlyString = string;

// Délka dne v milisekundách; data bez času jsou v UTC, kde má den vždy 24 hodin.
export const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

interface DateOnlyParts {
  year: number;
  month: number;
  day: number;
}

function parseDateOnly(value: string): DateOnlyParts | null {
  const match = DATE_ONLY_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  // Neexistující den (31. 2.) by `Date` tiše posunul do dalšího měsíce.
  const isValid =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return isValid ? { year, month, day } : null;
}

function formatDateOnlyParts({
  year,
  month,
  day,
}: DateOnlyParts): DateOnlyString {
  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

function assertValidDate(value: Date): void {
  if (Number.isNaN(value.getTime())) {
    throw new Error("Nelze převést neplatné datum.");
  }
}

/** Ověří formát YYYY-MM-DD i to, že den v kalendáři existuje. */
export function isDateOnlyString(value: string): value is DateOnlyString {
  return parseDateOnly(value) !== null;
}

/** Převede YYYY-MM-DD na půlnoc UTC pro zápis do databáze. */
export function dateOnlyToUtcDate(value: string): Date {
  const parts = parseDateOnly(value);

  if (!parts) {
    throw new Error(
      `Neplatné kalendářní datum "${value}". Očekáváno YYYY-MM-DD.`,
    );
  }

  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

/** Převede datum z databáze (půlnoc UTC) na YYYY-MM-DD. */
export function utcDateToDateOnly(value: Date): DateOnlyString {
  assertValidDate(value);

  return formatDateOnlyParts({
    year: value.getUTCFullYear(),
    month: value.getUTCMonth() + 1,
    day: value.getUTCDate(),
  });
}

/** Vrátí den, na který okamžik připadá v daném časovém pásmu. */
export function dateToDateOnlyInTimeZone(
  value: Date,
  timeZone: string,
): DateOnlyString {
  assertValidDate(value);

  // Části skládáme ručně, protože tvar celého výstupu Intl nezaručuje.
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).formatToParts(value);

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  const result = `${part("year")}-${part("month")}-${part("day")}`;

  if (!isDateOnlyString(result)) {
    throw new Error(
      `Nepodařilo se určit kalendářní datum pro časové pásmo "${timeZone}".`,
    );
  }

  return result;
}

/**
 * Vrátí dnešek v časovém pásmu aplikace. Server i prohlížeč tak mají
 * stejný dnešek, i když kontejner běží v UTC a uživatel třeba v cizině.
 */
export function todayDateOnly(now = new Date()): DateOnlyString {
  return dateToDateOnlyInTimeZone(now, APP_TIME_ZONE);
}

/**
 * Ověří datum z formuláře a převede ho na půlnoc UTC. Server action jde
 * zavolat s libovolnými daty, proto ověří i to, že jde o text.
 *
 * @throws {ActionError} s předanou hláškou, když hodnota není platné
 *   kalendářní datum YYYY-MM-DD.
 */
export function parseDateOnlyInput(value: unknown, message: string): Date {
  if (typeof value !== "string" || !isDateOnlyString(value)) {
    throw new ActionError(message);
  }

  return dateOnlyToUtcDate(value);
}
