import { ActionError } from "@/lib/action-result";
import { roundMoneyAmount } from "@/lib/amount";

import {
  type ImportBankId,
  MAX_IMPORT_FILE_MB,
  MAX_IMPORT_ROWS,
} from "../constants";
import { splitByCurrency } from "./currency";
import { decodeUploadedFile } from "./decode-file";
import { getParser } from "./parsers";
import type { ParsedImportTransaction } from "./types";

interface Statement {
  fileName: string;
  rows: ParsedImportTransaction[];

  // Řádky v cizí měně, které neimportujeme.
  skippedCount: number;
  skippedCurrencies: string[];
}

/**
 * Přečte nahraný výpis z banky a vrátí řádky, které jde importovat.
 *
 * Řádky v cizí měně jen spočítáme, aby je kontrola oznámila. Řádky
 * s nulovou částkou vynecháme, nic nemění.
 *
 * @throws {ActionError} když soubor chybí, je moc velký nebo nemá co
 *   importovat.
 */
export async function readStatement(
  file: FormDataEntryValue | null,
  bankId: ImportBankId,
): Promise<Statement> {
  if (!(file instanceof File)) {
    throw new ActionError("Soubor nebyl nahrán.");
  }

  if (file.size > MAX_IMPORT_FILE_MB * 1024 * 1024) {
    throw new ActionError(
      `Soubor je větší než ${MAX_IMPORT_FILE_MB} MB. Exportuj kratší období.`,
    );
  }

  const parsedRows = getParser(bankId).parse(await decodeUploadedFile(file));

  if (parsedRows.length === 0) {
    throw new ActionError("Soubor neobsahuje žádné transakce.");
  }

  const {
    rows: czkRows,
    skippedCount,
    skippedCurrencies,
  } = splitByCurrency(parsedRows);

  if (czkRows.length === 0) {
    throw new ActionError(
      `Soubor obsahuje transakce jen v cizí měně (${skippedCurrencies.join(", ")}) a ne v CZK. Vyber jiný soubor nebo exportuj z banky jen CZK.`,
    );
  }

  const rows = czkRows.filter((row) => roundMoneyAmount(row.amount) !== 0);

  if (rows.length === 0) {
    throw new ActionError("Soubor neobsahuje žádné transakce s částkou.");
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    throw new ActionError(
      `Soubor má víc než ${MAX_IMPORT_ROWS} transakcí. Exportuj kratší období.`,
    );
  }

  return { fileName: file.name, rows, skippedCount, skippedCurrencies };
}
