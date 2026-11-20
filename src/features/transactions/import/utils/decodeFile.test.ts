import assert from "node:assert/strict";

import test from "node:test";

import { decodeUploadedFile } from "./decodeFile";

const CSV_TEXT = '"Datum","Částka","Poznámka"\n"19.11.2026","-500,00","Nákup"';

test("CSV v UTF-8 se načte beze změny", async () => {
  const file = new File([CSV_TEXT], "export.csv", { type: "text/csv" });

  assert.equal(await decodeUploadedFile(file), CSV_TEXT);
});

test("CSV v kódování Windows-1250 se převede na správné znaky", async () => {
  // „Částka“ ve Windows-1250: Č = 0xC8, á = 0xE1
  const bytes = new Uint8Array([0xc8, 0xe1, 0x73, 0x74, 0x6b, 0x61]);

  const file = new File([bytes], "export.csv");

  assert.equal(await decodeUploadedFile(file), "Částka");
});

test("XLSX a PDF se odmítnou s návodem nahrát CSV", async () => {
  // XLSX je ZIP archiv (začíná „PK“), PDF začíná „%PDF“.
  const xlsx = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], "a.xlsx");

  const pdf = new File(["%PDF-1.7\n..."], "vypis.pdf");

  await assert.rejects(decodeUploadedFile(xlsx), {
    message:
      "Soubor je ve formátu Excel (XLSX). Nahrajte export pohybů ve formátu CSV.",
  });

  await assert.rejects(decodeUploadedFile(pdf), {
    message: "Soubor je ve formátu PDF. Nahrajte export pohybů ve formátu CSV.",
  });
});
