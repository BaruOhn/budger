import { ActionError } from "@/lib/action-result";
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

  /*
   * Některé banky (např. George od České spořitelny) ukončují řádky
   * s daty čárkou navíc, záhlaví ale ne. Papa Parse pak hlásí „Too
   * many fields“, i když je navíc jen prázdný sloupec – ten se ignoruje.
   */
  const blockingError = result.errors.find(
    (error) =>
      error.code !== "TooManyFields" ||
      !hasOnlyEmptyExtraFields(result.data[error.row ?? -1]),
  );

  if (blockingError) {
    throw new ActionError(describeCsvError(blockingError));
  }

  return result.data
    .map((row) => {
      // Prázdné sloupce navíc se neukládají ani do původních dat řádku.
      const cleanRow = { ...row };

      delete cleanRow[PARSED_EXTRA_KEY];

      return cleanRow;
    })
    .filter((row) => Object.values(row).some((value) => value.trim() !== ""));
}

// Pod tímto klíčem Papa Parse ukládá hodnoty sloupců navíc.
const PARSED_EXTRA_KEY = "__parsed_extra";

function hasOnlyEmptyExtraFields(
  row: Record<string, unknown> | undefined,
): boolean {
  const extra = row?.[PARSED_EXTRA_KEY];

  return (
    Array.isArray(extra) && extra.every((value) => String(value).trim() === "")
  );
}

function describeCsvError(error: Papa.ParseError): string {
  // error.row je pořadí řádku s daty od nuly; v souboru je před ním záhlaví.
  const line = error.row === undefined ? "" : `Řádek ${error.row + 2} `;

  switch (error.code) {
    case "TooManyFields":
      return `${line}má víc sloupců než záhlaví souboru. Zkontrolujte, že jste vybrali správnou banku a nahráváte CSV export pohybů.`;

    case "TooFewFields":
      return `${line}má méně sloupců než záhlaví souboru. Zkontrolujte, že jste vybrali správnou banku a nahráváte CSV export pohybů.`;

    case "MissingQuotes":
    case "InvalidQuotes":
      return `${line}obsahuje neuzavřené uvozovky, soubor se nepodařilo zpracovat.`;

    default:
      return "Soubor se nepodařilo zpracovat jako CSV.";
  }
}

export function firstNonEmpty(
  ...values: Array<string | undefined | null>
): string {
  return (
    values.find((value) => value != null && value.trim() !== "")?.trim() ?? ""
  );
}

export function parseCzechAmount(value: string): number {
  const normalized = value
    .replace(/\s/g, "")
    .replace("Kč", "")
    .replace(",", ".");

  const amount = Number(normalized);

  if (Number.isNaN(amount)) {
    throw new ActionError(`Neplatná částka: ${value}`);
  }

  return amount;
}

import type { DateOnlyString } from "../types";

export function parseCzechDate(rawValue: string): DateOnlyString {
  const value = rawValue.trim();

  if (!value) {
    throw new ActionError("Datum nesmí být prázdné.");
  }

  let year: number;
  let month: number;
  let day: number;

  // DD/MM/YYYY, DD.MM.YYYY nebo DD-MM-YYYY
  const europeanMatch = value.match(
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\s+.*)?$/,
  );

  // YYYY-MM-DD, případně ISO datum s časem
  const isoMatch = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);

  if (europeanMatch) {
    day = Number(europeanMatch[1]);
    month = Number(europeanMatch[2]);
    year = Number(europeanMatch[3]);
  } else if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    throw new ActionError(`Neplatný formát data: "${rawValue}".`);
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
    throw new ActionError(`Neplatné datum: "${originalValue}".`);
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  if (day < 1 || day > daysInMonth) {
    throw new ActionError(`Neplatné datum: "${originalValue}".`);
  }
}
