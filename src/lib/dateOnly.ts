//src/lib/dateOnly.ts
export type DateOnlyString = string;

const DATE_ONLY_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})$/;

interface DateOnlyParts {
  year: number;
  month: number;
  day: number;
}

function parseDateOnly(
  value: string,
): DateOnlyParts | null {
  const match =
    DATE_ONLY_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(
    Date.UTC(year, month - 1, day),
  );

  const isValid =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  if (!isValid) {
    return null;
  }

  return {
    year,
    month,
    day,
  };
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

/**
 * Ověří formát YYYY-MM-DD i skutečnou
 * existenci kalendářního dne.
 */
export function isDateOnlyString(
  value: string,
): value is DateOnlyString {
  return parseDateOnly(value) !== null;
}

/**
 * Převede kalendářní datum YYYY-MM-DD
 * na půlnoc UTC.
 *
 * Používá se při zápisu date-only hodnot
 * do Prisma/PostgreSQL.
 */
export function dateOnlyToUtcDate(
  value: string,
): Date {
  const parts = parseDateOnly(value);

  if (!parts) {
    throw new Error(
      `Neplatné kalendářní datum "${value}". Očekáváno YYYY-MM-DD.`,
    );
  }

  return new Date(
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
    ),
  );
}

/**
 * Převede date-only hodnotu načtenou
 * z databáze na YYYY-MM-DD.
 *
 * Používá UTC části, protože date-only
 * hodnoty ukládáme jako půlnoc UTC.
 */
export function utcDateToDateOnly(
  value: Date,
): DateOnlyString {
  if (Number.isNaN(value.getTime())) {
    throw new Error(
      "Nelze převést neplatné datum.",
    );
  }

  return formatDateOnlyParts({
    year: value.getUTCFullYear(),
    month: value.getUTCMonth() + 1,
    day: value.getUTCDate(),
  });
}

/**
 * Převede lokální kalendářní den uživatele
 * na YYYY-MM-DD.
 *
 * Používá se například pro výchozí hodnotu
 * HTML inputu type="date".
 */
export function localDateToDateOnly(
  value: Date,
): DateOnlyString {
  if (Number.isNaN(value.getTime())) {
    throw new Error(
      "Nelze převést neplatné datum.",
    );
  }

  return formatDateOnlyParts({
    year: value.getFullYear(),
    month: value.getMonth() + 1,
    day: value.getDate(),
  });
}

/**
 * Vrátí kalendářní datum pro konkrétní
 * časové pásmo.
 *
 * Používá se například pro cílový den
 * generování pravidelných transakcí.
 */
export function dateToDateOnlyInTimeZone(
  value: Date,
  timeZone: string,
): DateOnlyString {
  if (
    Number.isNaN(
      value.getTime(),
    )
  ) {
    throw new Error(
      "Nelze převést neplatné datum.",
    );
  }

  const parts =
    new Intl.DateTimeFormat(
      "en-CA",
      {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        timeZone,
      },
    ).formatToParts(value);

  const year =
    parts.find(
      (part) =>
        part.type === "year",
    )?.value;

  const month =
    parts.find(
      (part) =>
        part.type === "month",
    )?.value;

  const day =
    parts.find(
      (part) =>
        part.type === "day",
    )?.value;

  const result =
    `${year ?? ""}-${month ?? ""}-${day ?? ""}`;

  if (
    !isDateOnlyString(
      result,
    )
  ) {
    throw new Error(
      `Nepodařilo se určit kalendářní datum pro časové pásmo "${timeZone}".`,
    );
  }

  return result;
}