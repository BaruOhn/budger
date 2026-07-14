// src/features/transactions/import/parsers/csob.ts

import type { BankParser, ParsedImportTransaction } from "../types";
import {
  firstNonEmpty,
  parseCsvToObjects,
  parseCzechAmount,
  parseCzechDate,
} from "../utils/csv";

export const csobParser: BankParser = {
  bankId: "csob",

  parse(input) {
    const rows = parseCsvToObjects(normalizeCsobInput(input));

    return rows.map(
      (row, index): ParsedImportTransaction => {
        const rawNote = getRowValue(
          row,
          "personal note",
          "note",
          "Poznámka",
          "Zpráva pro příjemce",
          "Popis",
        );

        const transactionType = getRowValue(
          row,
          "transaction type",
          "Typ transakce",
        );

        const rawDate = firstNonEmpty(
          extractCsobCardTransactionDate(
            rawNote,
            transactionType,
          ),
          getRowValue(
            row,
            "due date",
            "Datum zaúčtování",
            "Datum provedení",
            "Datum splatnosti",
            "Datum",
            "date",
          ),
        );

        if (!rawDate) {
          throw new Error(
            `Na řádku ${index + 2} chybí datum transakce.`,
          );
        }

        const rawAmountValue = getRowValue(
          row,
          "amount",
          "Částka",
          "Objem",
        );

        if (!rawAmountValue) {
          throw new Error(
            `Na řádku ${index + 2} chybí částka transakce.`,
          );
        }

        const rawAmount =
          parseCzechAmount(rawAmountValue);

        const placeFromCardNote =
          extractCsobPlace(rawNote);

        const counterparty = firstNonEmpty(
          getRowValue(
            row,
            "counter account name",
            "Název protiúčtu",
          ),
          getRowValue(
            row,
            "original payer",
            "Původní plátce",
          ),
          getRowValue(
            row,
            "the final beneficiary",
            "Konečný příjemce",
          ),
          placeFromCardNote,
          formatCounterAccount(row),
        );

        const note = firstNonEmpty(
          getRowValue(row, "personal note"),
          placeFromCardNote,
          getRowValue(row, "note"),
          getRowValue(row, "standing order name"),
          transactionType,
          counterparty,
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
              "variable symbol",
              "Variabilní symbol",
              "VS",
            ) || undefined,
          rawData: row,
        };
      },
    );
  },
};

function normalizeCsobInput(input: string): string {
  const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/);

  const headerIndex = lines.findIndex((line) => {
    const normalizedLine = line
      .replace(/^\uFEFF/, "")
      .trim()
      .toLowerCase();

    return (
      normalizedLine.startsWith("account number;") &&
      normalizedLine.includes("due date;") &&
      normalizedLine.includes("amount;")
    );
  });

  if (headerIndex === -1) {
    throw new Error(
      "Soubor ČSOB neobsahuje očekávanou hlavičku transakcí."
    );
  }

  return lines.slice(headerIndex).join("\n");
}

function getRowValue(
  row: Record<string, string>,
  ...keys: string[]
): string {
  const directValue = firstNonEmpty(...keys.map((key) => row[key]));

  if (directValue) {
    return directValue;
  }

  const normalizedKeys = new Set(
    keys.map((key) => normalizeHeaderKey(key))
  );

  const matchingEntry = Object.entries(row).find(([key, value]) => {
    return (
      normalizedKeys.has(normalizeHeaderKey(key)) &&
      value != null &&
      value.trim() !== ""
    );
  });

  return matchingEntry?.[1]?.trim() ?? "";
}

function normalizeHeaderKey(value: string): string {
  return value.replace(/^\uFEFF/, "").trim().toLowerCase();
}

function formatCounterAccount(row: Record<string, string>): string {
  const account = getRowValue(row, "counter account", "Protiúčet");
  const bankCode = getRowValue(
    row,
    "counter account bank code",
    "Kód banky protiúčtu"
  );

  if (account && bankCode) {
    return `${account}/${bankCode}`;
  }

  return account;
}

function extractCsobPlace(note: string): string {
  const placeMatch = note.match(/(?:Place|Místo):\s*(.+?)(?:\s+Částka:|$)/i);

  return placeMatch?.[1]?.trim() ?? "";
}

function extractCsobCardTransactionDate(
  note: string,
  transactionType: string,
): string {
  const isCardTransaction =
    /card|kart/i.test(transactionType);

  if (!isCardTransaction || !note) {
    return "";
  }

  const match = note.match(
    /\b(\d{1,2}[./]\d{1,2}[./]\d{4})\b/,
  );

  return match?.[1] ?? "";
}