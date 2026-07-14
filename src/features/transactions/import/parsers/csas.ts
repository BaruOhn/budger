// src/features/transactions/import/parsers/csas.ts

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

export const csasParser: BankParser = {
  bankId: "csas",

  parse(input) {
    const rows = parseCsvToObjects(input);

    return rows.map(
      (row, index): ParsedImportTransaction => {
        const rawDate = getRowValue(
          row,
          "Datum provedení",
          "Datum transakce",
          "Datum zaúčtování",
          "Datum splatnosti",
          "Datum",
          "date",
        );

        if (!rawDate) {
          throw new Error(
            `Na řádku ${index + 2} chybí datum transakce.`,
          );
        }

        const rawAmountValue = getRowValue(
          row,
          "Částka",
          "Objem",
          "amount",
        );

        if (!rawAmountValue) {
          throw new Error(
            `Na řádku ${index + 2} chybí částka transakce.`,
          );
        }

        const rawAmount =
          parseCzechAmount(rawAmountValue);

        const counterparty = firstNonEmpty(
          getRowValue(
            row,
            "Název protiúčtu",
            "Název protistrany",
            "Název účtu protistrany",
          ),
          getRowValue(row, "Protiúčet"),
          getRowValue(row, "IBAN"),
        );

        const note = firstNonEmpty(
          getRowValue(
            row,
            "Zpráva pro příjemce",
            "Poznámka",
            "Popis",
          ),
          getRowValue(
            row,
            "Název protiúčtu",
            "Název protistrany",
          ),
          getRowValue(row, "Protiúčet"),
        );

        return {
          date: parseCzechDate(rawDate),
          amount: Math.abs(rawAmount),
          type:
            rawAmount < 0
              ? "expense"
              : "income",
          note: note || undefined,
          counterparty:
            counterparty || undefined,
          variableSymbol:
            getRowValue(
              row,
              "Variabilní symbol",
              "VS",
              "variableSymbol",
            ) || undefined,
          rawData: row,
        };
      },
    );
  },
};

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