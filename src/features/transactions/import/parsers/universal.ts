// src/features/transactions/import/parsers/universal.ts

import type {
  BankParser,
  ParsedImportTransaction,
} from "../types";
import {
  firstNonEmpty,
  parseCsvToObjects,
  parseCzechAmount,
  parseCzechDate,
} from "../utils/csv";

type UniversalTransactionType =
  | "income"
  | "expense";

export const universalParser: BankParser = {
  bankId: "universal",

  parse(input) {
    const rows = parseCsvToObjects(input);

    return rows.map(
      (row, index): ParsedImportTransaction => {
        const rawDate = getRowValue(
          row,
          "date",
          "datum",
          "datum transakce",
        );

        if (!rawDate) {
          throw new Error(
            `Na řádku ${index + 2} chybí datum transakce.`,
          );
        }

        const rawAmountValue = getRowValue(
          row,
          "amount",
          "castka",
          "částka",
          "objem",
        );

        if (!rawAmountValue) {
          throw new Error(
            `Na řádku ${index + 2} chybí částka transakce.`,
          );
        }

        const rawAmount =
          parseCzechAmount(rawAmountValue);

        const rawType = getRowValue(
          row,
          "type",
          "typ",
        ).toLowerCase();

        const type = resolveTransactionType(
          rawType,
          rawAmount,
          index,
        );

        const counterparty = getRowValue(
          row,
          "counterparty",
          "protistrana",
          "nazev protistrany",
          "název protistrany",
        );

        const note = firstNonEmpty(
          getRowValue(
            row,
            "note",
            "poznamka",
            "poznámka",
            "popis",
          ),
          counterparty,
        );

        const variableSymbol = getRowValue(
          row,
          "variableSymbol",
          "variable_symbol",
          "variabilniSymbol",
          "variabilníSymbol",
          "variabilni_symbol",
          "variabilní_symbol",
          "vs",
        );

        return {
          date: parseCzechDate(rawDate),
          amount: Math.abs(rawAmount),
          type,
          note: note || undefined,
          counterparty:
            counterparty || undefined,
          variableSymbol:
            variableSymbol || undefined,
          rawData: row,
        };
      },
    );
  },
};

function resolveTransactionType(
  rawType: string,
  rawAmount: number,
  index: number,
): UniversalTransactionType {
  if (!rawType) {
    return rawAmount < 0
      ? "expense"
      : "income";
  }

  if (
    rawType === "income" ||
    rawType === "prijem" ||
    rawType === "příjem"
  ) {
    return "income";
  }

  if (
    rawType === "expense" ||
    rawType === "vydaj" ||
    rawType === "výdaj"
  ) {
    return "expense";
  }

  throw new Error(
    `Na řádku ${index + 2} má sloupec type neplatnou hodnotu. ` +
      "Použijte income nebo expense.",
  );
}

function getRowValue(
  row: Record<string, string>,
  ...keys: string[]
): string {
  const normalizedKeys = new Set(
    keys.map(normalizeHeaderKey),
  );

  const matchingEntry = Object.entries(row).find(
    ([key, value]) =>
      normalizedKeys.has(
        normalizeHeaderKey(key),
      ) &&
      value != null &&
      value.trim() !== "",
  );

  return matchingEntry?.[1]?.trim() ?? "";
}

function normalizeHeaderKey(
  value: string,
): string {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[\s_-]+/g, "");
}