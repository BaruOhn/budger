import { ActionError } from "@/lib/action-result";

import type { BankParser, ParsedImportTransaction } from "../types";
import {
  firstNonEmpty,
  parseCsvToObjects,
  parseCzechAmount,
  parseCzechDate,
} from "../utils/csv";

export const airbankParser: BankParser = {
  bankId: "airbank",

  parse(input) {
    const rows = parseCsvToObjects(input);

    return rows.map((row, index): ParsedImportTransaction => {
      const rawDate = firstNonEmpty(
        row["Datum provedení"],
        row["Datum zaúčtování"],
        row["Datum splatnosti"],
        row["Datum"],
        row["date"],
      );

      if (!rawDate) {
        throw new ActionError(`Na řádku ${index + 2} chybí datum transakce.`);
      }

      const rawAmountValue = firstNonEmpty(
        row["Částka v měně účtu"],
        row["Částka"],
        row["Objem"],
        row["amount"],
      );

      if (!rawAmountValue) {
        throw new ActionError(`Na řádku ${index + 2} chybí částka transakce.`);
      }

      const rawAmount = parseCzechAmount(rawAmountValue);

      /*
       * Rozhoduje měna, ve které je importovaná částka. U platby
       * kartou v cizině je částka v měně účtu v korunách, i když
       * výpis uvádí i původní cizí měnu.
       */
      const currency = row["Částka v měně účtu"]
        ? row["Měna účtu"]
        : firstNonEmpty(row["Měna"], row["currency"]);

      const note = firstNonEmpty(
        row["Poznámka pro mne"],
        row["Zpráva pro příjemce"],
        row["Poznámka k úhradě"],
        row["Obchodní místo"],
        row["Název protistrany"],
        row["Kategorie plateb"],
        row["Typ úhrady"],
      );

      return {
        date: parseCzechDate(rawDate),
        amount: Math.abs(rawAmount),
        type: rawAmount < 0 ? "expense" : "income",
        note: note || undefined,
        counterparty:
          firstNonEmpty(
            row["Název protistrany"],
            row["Název účtu protistrany"],
            row["Obchodní místo"],
          ) || undefined,
        variableSymbol: firstNonEmpty(row["Variabilní symbol"]) || undefined,
        currency: currency || undefined,
        rawData: row,
      };
    });
  },
};
