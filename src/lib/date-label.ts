import {
  DAY_MS,
  dateOnlyToUtcDate,
  isDateOnlyString,
  type DateOnlyString,
} from "@/lib/date-only";

/*
 * Data formátujeme v UTC, aby se den neposunul podle časového pásma
 * prohlížeče.
 */

const RELATIVE_DAYS: Record<number, string> = {
  [-1]: "Včera",
  0: "Dnes",
  1: "Zítra",
};

const dateFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const dayMonthFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const weekdayDateFormatter = new Intl.DateTimeFormat("cs-CZ", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Naformátuje datum bez roku („5. prosince“), když rok plyne z okolí. */
export function formatDayMonth(value: DateOnlyString): string {
  return dayMonthFormatter.format(dateOnlyToUtcDate(value));
}

/** Naformátuje datum s dnem v týdnu („sobota 5. prosince 2026“). */
export function formatWeekdayDate(value: DateOnlyString): string {
  return weekdayDateFormatter.format(dateOnlyToUtcDate(value));
}

/** Naformátuje datum krátce („5. 12. 2026“), neplatné jako výzvu „Vyber datum“. */
export function formatDateOnlyShort(value: string): string {
  return isDateOnlyString(value)
    ? shortDateFormatter.format(dateOnlyToUtcDate(value))
    : "Vyber datum";
}

/**
 * Naformátuje datum pod nadpisem okna („Dnes, 5. prosince 2026“).
 *
 * Včerejšek, dnešek a zítřek doplníme slovem, protože jsou to nejčastější
 * volby a z data samotného nejsou hned poznat. Neplatné datum vrátí
 * výzvu „Vyber datum“.
 */
export function formatDateOnlyLabel(value: string, today: string): string {
  if (!isDateOnlyString(value)) {
    return "Vyber datum";
  }

  const formatted = dateFormatter.format(dateOnlyToUtcDate(value));

  if (!isDateOnlyString(today)) {
    return formatted;
  }

  const dayDifference = Math.round(
    (dateOnlyToUtcDate(value).getTime() - dateOnlyToUtcDate(today).getTime()) /
      DAY_MS,
  );

  const relative = RELATIVE_DAYS[dayDifference];

  return relative ? `${relative}, ${formatted}` : formatted;
}
