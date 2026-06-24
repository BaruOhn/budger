// src/features/transactions/import/parsers/csas.ts

import type { BankParser, ParsedImportTransaction } from "../types";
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

    return rows.map((row, index): ParsedImportTransaction => {
      const rawDate = firstNonEmpty(
        row["Datum zaúčtování"],
        row["Datum provedení"],
        row["Datum splatnosti"],
        row["Datum"],
        row["date"]
      );

      if (!rawDate) {
        throw new Error(`Na řádku ${index + 2} chybí datum transakce.`);
      }

      const rawAmountValue = firstNonEmpty(
        row["Částka"],
        row["Objem"],
        row["amount"]
      );

      if (!rawAmountValue) {
        throw new Error(`Na řádku ${index + 2} chybí částka transakce.`);
      }

      const rawAmount = parseCzechAmount(rawAmountValue);

      const counterparty = firstNonEmpty(
        row["Název protiúčtu"],
        row["Název protistrany"],
        row["Název účtu protistrany"],
        row["Protiúčet"],
        row["IBAN"]
      );

      const note = firstNonEmpty(
        row["Zpráva pro příjemce"],
        row["Poznámka"],
        row["Popis"],
        row["Název protiúčtu"],
        row["Protiúčet"]
      );

      return {
        date: parseCzechDate(rawDate),
        amount: Math.abs(rawAmount),
        type: rawAmount < 0 ? "expense" : "income",
        note: note || undefined,
        counterparty: counterparty || undefined,
        variableSymbol:
          firstNonEmpty(
            row["Variabilní symbol"],
            row["VS"],
            row["variableSymbol"]
          ) || undefined,
        rawData: row,
      };
    });
  },
};