import { ActionError } from "@/lib/action-result";
import * as XLSX from "xlsx";

export async function decodeUploadedFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();

  if (isProbablyXlsx(buffer)) {
    return decodeSpreadsheetAsCsvText(buffer);
  }

  const utf8Text = new TextDecoder("utf-8", { fatal: false }).decode(buffer);

  if (!utf8Text.includes("�")) {
    return utf8Text;
  }

  return new TextDecoder("windows-1250").decode(buffer);
}

function isProbablyXlsx(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer);

  // XLSX je ZIP, začíná na PK
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function decodeSpreadsheetAsCsvText(buffer: ArrayBuffer): string {
  const workbook = XLSX.read(buffer, {
    type: "array",
    raw: false,
    cellDates: false,
  });

  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new ActionError("Soubor neobsahuje žádný list.");
  }

  const sheet = workbook.Sheets[sheetName];

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
    raw: false,
  });

  const normalizedRows = rows
    .map((row) => row.map((cell) => String(cell ?? "").trim()))
    .filter((row) => row.some((cell) => cell !== ""));

  if (normalizedRows.length === 0) {
    throw new ActionError("Soubor neobsahuje žádná data.");
  }

  /**
   * Česká spořitelna v dodaném souboru ukládá každý CSV řádek
   * jako jednu buňku v XLSX souboru.
   */
  const isWrappedCsv = normalizedRows.every((row) => {
    const nonEmptyCells = row.filter((cell) => cell !== "");
    return nonEmptyCells.length <= 1;
  });

  if (isWrappedCsv && normalizedRows.some((row) => row[0]?.includes(";"))) {
    return normalizedRows.map((row) => row[0] ?? "").join("\n");
  }

  /**
   * Fallback pro běžné XLSX tabulky, pokud by banka někdy začala
   * exportovat opravdu sloupce místo CSV řádků v jedné buňce.
   */
  return XLSX.utils.sheet_to_csv(sheet, {
    FS: ";",
    RS: "\n",
    blankrows: false,
  });
}
