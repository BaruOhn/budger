import { dateOnlyToUtcDate, isDateOnlyString } from "@/lib/dateOnly";

const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const RELATIVE_DAYS: Record<number, string> = {
  [-1]: "Včera",
  0: "Dnes",
  1: "Zítra",
};

/**
 * Datum pod nadpisem okna (MOD1b): „Dnes, 5. prosince 2026“, „Včera, …“,
 * „Zítra, …“, jinak jen „5. prosince 2026“. Obě data jsou YYYY-MM-DD,
 * počítá se v UTC, aby výsledek nezávisel na časovém pásmu prohlížeče.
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
