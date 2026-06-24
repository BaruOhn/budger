// src/features/transactions/import/utils/csv.ts

import Papa from "papaparse";

export function parseCsvToObjects(input: string): Record<string, string>[] {
  const normalizedInput = input
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line, index) => {
      if (index === 0 && line.trim().toLowerCase().startsWith("sep=")) {
        return false;
      }

      return true;
    })
    .join("\n");

  const result = Papa.parse<Record<string, string>>(normalizedInput, {
    header: true,
    skipEmptyLines: "greedy",
    delimiter: "",
    delimitersToGuess: [";", ",", "\t", "|"],
    transformHeader: (header) => header.replace(/^\uFEFF/, "").trim(),
    transform: (value) => value.trim(),
  });

  if (result.errors.length > 0) {
    throw new Error(
      result.errors[0]?.message ?? "Soubor se nepodařilo zpracovat."
    );
  }

  return result.data.filter((row) =>
    Object.values(row).some((value) => value.trim() !== "")
  );
}

export function firstNonEmpty(
  ...values: Array<string | undefined | null>
): string {
  return values.find((value) => value != null && value.trim() !== "")?.trim() ?? "";
}

export function parseCzechAmount(value: string): number {
  const normalized = value
    .replace(/\s/g, "")
    .replace("Kč", "")
    .replace(",", ".");

  const amount = Number(normalized);

  if (Number.isNaN(amount)) {
    throw new Error(`Neplatná částka: ${value}`);
  }

  return amount;
}

export function parseCzechDate(value: string): Date {
  const trimmed = value.trim();

  const dotMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);

  if (dotMatch) {
    const [, day, month, year] = dotMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (slashMatch) {
    const [, day, month, year] = slashMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const date = new Date(trimmed);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Neplatné datum: ${value}`);
  }

  return date;
}