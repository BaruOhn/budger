import assert from "node:assert/strict";

import test from "node:test";

import { airbankParser } from "../parsers/airbank";
import { csasParser } from "../parsers/csas";
import { csobParser } from "../parsers/csob";
import { universalParser } from "../parsers/universal";

import { normalizeCurrency, splitByCurrency } from "./currency";

test("chybějící nebo prázdná měna se bere jako koruny", () => {
  assert.equal(normalizeCurrency(undefined), "CZK");
  assert.equal(normalizeCurrency(" "), "CZK");
  assert.equal(normalizeCurrency("Kč"), "CZK");
  assert.equal(normalizeCurrency("czk"), "CZK");
  assert.equal(normalizeCurrency(" eur "), "EUR");
});

test("řádky v cizí měně se přeskočí a vrátí se jejich počet a měny", () => {
  const rows = universalParser.parse(
    [
      "date;amount;currency",
      "2026-11-01;-100;CZK",
      "2026-11-02;-5;USD",
      "2026-11-03;-10;EUR",
      "2026-11-04;-20;eur",
      "2026-11-05;300;",
    ].join("\n"),
  );

  const result = splitByCurrency(rows);

  assert.deepEqual(
    result.rows.map((row) => row.date),
    ["2026-11-01", "2026-11-05"],
  );

  assert.equal(result.skippedCount, 3);

  assert.deepEqual(result.skippedCurrencies, ["EUR", "USD"]);
});

test("univerzální CSV bez sloupce s měnou se importuje celé", () => {
  const rows = universalParser.parse("date;amount\n2026-11-01;-100");

  assert.equal(splitByCurrency(rows).skippedCount, 0);
});

test("Česká spořitelna čte měnu ze sloupce Měna", () => {
  const [row] = csasParser.parse(
    "Datum zaúčtování;Částka;Měna\n01.11.2026;-10,00;EUR",
  );

  assert.equal(row.currency, "EUR");
});

test("ČSOB čte měnu ze sloupce currency", () => {
  const [row] = csobParser.parse(
    "account number;due date;amount;currency\n123;01.11.2026;-10,00;EUR",
  );

  assert.equal(row.currency, "EUR");
});

test("Air Bank posuzuje měnu účtu, ne původní měnu platby", () => {
  const [row] = airbankParser.parse(
    [
      "Datum provedení;Měna účtu;Částka v měně účtu;Měna",
      "01.11.2026;CZK;-245,00;EUR",
    ].join("\n"),
  );

  assert.equal(row.currency, "CZK");

  assert.equal(row.amount, 245);
});
