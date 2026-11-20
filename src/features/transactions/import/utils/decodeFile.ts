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

  /*
   * George (Česká spořitelna) exportuje CSV v UTF-16 – každý znak
   * má dva bajty. Přečtený jako UTF-8 by měl mezi znaky nulové
   * bajty a parser by nesouhlasil s počtem sloupců.
   */
  const utf16Encoding = detectUtf16Encoding(new Uint8Array(buffer));

  if (utf16Encoding) {
    // TextDecoder značku pořadí bajtů (BOM) sám odstraní.
    return new TextDecoder(utf16Encoding).decode(buffer);
  }

  const utf8Text = new TextDecoder("utf-8", { fatal: false }).decode(buffer);

  if (!utf8Text.includes("�")) {
    return utf8Text;
  }

  // Starší exporty českých bank bývají v kódování Windows-1250.
  return new TextDecoder("windows-1250").decode(buffer);
}

function detectUtf16Encoding(
  bytes: Uint8Array,
): "utf-16le" | "utf-16be" | null {
  // Značka pořadí bajtů (BOM) na začátku souboru.
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return "utf-16le";

  if (bytes[0] === 0xfe && bytes[1] === 0xff) return "utf-16be";

  /*
   * Bez BOM: znaky ASCII (uvozovky, čárky, číslice) mají v UTF-16
   * jeden z dvojice bajtů nulový – v LE druhý, v BE první.
   * V textovém CSV v UTF-8 nebo Windows-1250 nulové bajty nejsou.
   */
  const sample = bytes.subarray(0, 512);

  let zerosAtEven = 0;
  let zerosAtOdd = 0;

  sample.forEach((byte, index) => {
    if (byte !== 0) return;

    if (index % 2 === 0) zerosAtEven += 1;
    else zerosAtOdd += 1;
  });

  const pairs = sample.length / 2;

  if (pairs > 0 && zerosAtOdd / pairs > 0.3) return "utf-16le";

  if (pairs > 0 && zerosAtEven / pairs > 0.3) return "utf-16be";

  return null;
}

function detectUnsupportedFormat(bytes: Uint8Array): string | null {
  const match = UNSUPPORTED_FILE_SIGNATURES.find((signature) =>
    signature.bytes.every((byte, index) => bytes[index] === byte),
  );

  return match?.format ?? null;
}
