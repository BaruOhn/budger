import assert from "node:assert/strict";
import test from "node:test";

import { csasParser } from "./csas";

/*
 * Záhlaví odpovídá skutečnému CSV exportu historie transakcí z George
 * (11/2026), hodnoty jsou smyšlené.
 */
const GEORGE_HEADER = [
  "Název účtu vlastníka",
  "Číslo účtu vlastníka",
  "Datum zaúčtování",
  "Název protiúčtu",
  "IBAN",
  "BIC",
  "Protiúčet",
  "Bankovní kód protiúčtu",
  "Částka",
  "Měna",
];

function georgeCsv(...rows: string[][]): string {
  return [GEORGE_HEADER, ...rows]
    .map((row) => row.map((value) => `"${value}"`).join(","))
    .join("\r\n");
}

function georgeRow(overrides: {
  date?: string;
  name?: string;
  amount: string;
}) {
  return [
    "Standard účet",
    "123/0800",
    overrides.date ?? "19.11.2026",
    overrides.name ?? "Jan Novák",
    "CZ6508000000192000145399",
    "GIBACZPX",
    "34566/0800",
    "0800",
    overrides.amount,
    "CZK",
  ];
}

test("export z George: záporná částka je výdaj, kladná příjem", () => {
  const [expense, income] = csasParser.parse(
    georgeCsv(
      georgeRow({ amount: "-500,00" }),
      georgeRow({
        date: "1.12.2026",
        name: "Zaměstnavatel s.r.o.",
        amount: "150 000,00",
      }),
    ),
  );

  assert.deepEqual(
    { date: expense.date, amount: expense.amount, type: expense.type },
    { date: "2026-11-19", amount: 500, type: "expense" },
  );

  assert.deepEqual(
    { date: income.date, amount: income.amount, type: income.type },
    { date: "2026-12-01", amount: 150000, type: "income" },
  );
});

test("export z George: protistrana a poznámka z názvu protiúčtu", () => {
  const [row] = csasParser.parse(georgeCsv(georgeRow({ amount: "-89,90" })));

  // Export bez sloupce se zprávou použije jako poznámku název protiúčtu.
  assert.equal(row.counterparty, "Jan Novák");

  assert.equal(row.note, "Jan Novák");

  assert.equal(row.amount, 89.9);

  // Původní řádek ukládáme pro zobrazení podrobností v kontrole importu.
  assert.equal(row.rawData?.["Měna"], "CZK");
});

test("export z George: tisíce oddělené nezlomitelnou mezerou a BOM na začátku", () => {
  const [row] = csasParser.parse(
    "﻿" + georgeCsv(georgeRow({ amount: "-12 345,67" })),
  );

  assert.equal(row.amount, 12345.67);
});

test("chybějící datum nebo částka vrací srozumitelnou chybu s číslem řádku", () => {
  assert.throws(
    () => csasParser.parse(georgeCsv(georgeRow({ date: "", amount: "-1,00" }))),
    { message: "Na řádku 2 chybí datum transakce." },
  );

  assert.throws(() => csasParser.parse(georgeCsv(georgeRow({ amount: "" }))), {
    message: "Na řádku 2 chybí částka transakce.",
  });
});
