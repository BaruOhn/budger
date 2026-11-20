import { ActionError } from "@/lib/action-result";

/*
 * Import podporuje jen CSV (všechny podporované banky ho umí exportovat).
 * Binární formáty se rozpoznají podle prvních bajtů souboru
 * a uživatel dostane srozumitelnou chybu místo nesmyslných řádků.
 */
const UNSUPPORTED_FILE_SIGNATURES = [
  // XLSX (a jiné soubory MS Office) jsou ZIP archivy, začínají na „PK“.
  { bytes: [0x50, 0x4b], format: "Excel (XLSX)" },
  // PDF začíná na „%PDF“, např. měsíční výpis z banky.
  { bytes: [0x25, 0x50, 0x44, 0x46], format: "PDF" },
] as const;

export async function decodeUploadedFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();

  const unsupportedFormat = detectUnsupportedFormat(new Uint8Array(buffer));

  if (unsupportedFormat) {
    throw new ActionError(
      `Soubor je ve formátu ${unsupportedFormat}. Nahrajte export pohybů ve formátu CSV.`,
    );
  }

  const utf8Text = new TextDecoder("utf-8", { fatal: false }).decode(buffer);

  if (!utf8Text.includes("�")) {
    return utf8Text;
  }

  // Starší exporty českých bank bývají v kódování Windows-1250.
  return new TextDecoder("windows-1250").decode(buffer);
}

function detectUnsupportedFormat(bytes: Uint8Array): string | null {
  const match = UNSUPPORTED_FILE_SIGNATURES.find((signature) =>
    signature.bytes.every((byte, index) => bytes[index] === byte),
  );

  return match?.format ?? null;
}
