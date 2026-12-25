import assert from "node:assert/strict";
import test from "node:test";

import { getRowValue, parseCsvToObjects, parseCzechAmount } from "./csv";

const HEADER = '"Datum","Částka","Měna"';

test("čárka navíc na konci řádků s daty se ignoruje", () => {
  const rows = parseCsvToObjects(
    `${HEADER}\n"19.11.2026","-500,00","CZK",\n"20.11.2026","150,00","CZK",`,
  );

  assert.deepEqual(rows, [
    { Datum: "19.11.2026", Částka: "-500,00", Měna: "CZK" },
    { Datum: "20.11.2026", Částka: "150,00", Měna: "CZK" },
  ]);
});

test("neprázdný sloupec navíc je chyba s číslem řádku", () => {
  assert.throws(
    () =>
      parseCsvToObjects(
        `${HEADER}\n"19.11.2026","-500,00","CZK"\n"20.11.2026","150,00","CZK","navíc"`,
      ),
    {
      message:
        "Řádek 3 má víc sloupců než záhlaví souboru. Zkontroluj, že máš vybranou správnou banku a nahráváš CSV export pohybů.",
    },
  );
});

test("chybějící sloupec je chyba s číslem řádku", () => {
  assert.throws(() => parseCsvToObjects(`${HEADER}\n"19.11.2026","-500,00"`), {
    message: /^Řádek 2 má méně sloupců než záhlaví souboru\./,
  });
});

test("prázdné řádky a řádek sep= se přeskočí", () => {
  const rows = parseCsvToObjects(
    `sep=,\n${HEADER}\n\n"19.11.2026","-500,00","CZK"\n\n`,
  );

  assert.equal(rows.length, 1);
});

test("částka v různých zápisech bank", () => {
  const cases: [string, number][] = [
    ["-1 234,56", -1234.56],
    ["1.234,56", 1234.56],
    ["1,234.56", 1234.56],
    ["1.234.567", 1234567],
    ["−250,00", -250],
    ["250 CZK", 250],
    ["1 250,50 Kč", 1250.5],
    ["+1500", 1500],
    ["12.5", 12.5],
    ["0,00", 0],
  ];

  for (const [input, expected] of cases) {
    assert.equal(parseCzechAmount(input), expected, input);
  }
});

test("hodnota, která není částka, je chyba", () => {
  for (const input of ["", "abc", "12,5,0", "0x10", "1-2"]) {
    assert.throws(() => parseCzechAmount(input), /Neplatná částka/, input);
  }
});

test("rozhoduje pořadí sloupců v dotazu, ne v souboru", () => {
  const row = {
    "Datum zaúčtování": "2.12.2026",
    "Datum provedení": "1.12.2026",
  };

  assert.equal(
    getRowValue(row, "Datum provedení", "Datum zaúčtování"),
    "1.12.2026",
  );
  assert.equal(getRowValue(row, "datum_zauctovani"), "2.12.2026");
  assert.equal(getRowValue({ "Datum provedení": " " }, "Datum provedení"), "");
});
