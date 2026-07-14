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

import type { DateOnlyString } from "../types";

export function parseCzechDate(
  rawValue: string,
): DateOnlyString {
  const value = rawValue.trim();

  if (!value) {
    throw new Error("Datum nesmí být prázdné.");
  }

  let year: number;
  let month: number;
  let day: number;

  // DD/MM/YYYY, DD.MM.YYYY nebo DD-MM-YYYY
  const europeanMatch = value.match(
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\s+.*)?$/,
  );

  // YYYY-MM-DD, případně ISO datum s časem
  const isoMatch = value.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/,
  );

  if (europeanMatch) {
    day = Number(europeanMatch[1]);
    month = Number(europeanMatch[2]);
    year = Number(europeanMatch[3]);
  } else if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    throw new Error(
      `Neplatný formát data: "${rawValue}".`,
    );
  }

  validateDateParts(year, month, day, rawValue);

  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

function validateDateParts(
  year: number,
  month: number,
  day: number,
  originalValue: string,
): void {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1 ||
    month < 1 ||
    month > 12
  ) {
    throw new Error(
      `Neplatné datum: "${originalValue}".`,
    );
  }

  const daysInMonth = new Date(
    Date.UTC(year, month, 0),
  ).getUTCDate();

  if (day < 1 || day > daysInMonth) {
    throw new Error(
      `Neplatné datum: "${originalValue}".`,
    );
  }
}