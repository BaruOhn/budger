import assert from "node:assert/strict";

import test from "node:test";

import { parseCsvToObjects } from "./csv";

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
        "Řádek 3 má víc sloupců než záhlaví souboru. Zkontrolujte, že jste vybrali správnou banku a nahráváte CSV export pohybů.",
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
