import assert from "node:assert/strict";
import test from "node:test";

import { universalParser } from "./universal";

// Stejný formát, jaký ukazuje návod `UniversalCsvGuide`.
const HEADER = "date;amount;type;note;counterparty";

test("univerzální CSV: přečte řádky z návodu", () => {
  const [expense, income] = universalParser.parse(
    [
      HEADER,
      "2026-06-24;-250.50;expense;Oběd;Bistro Praha",
      "2026-06-25;30000;income;Výplata;ACME s.r.o.",
    ].join("\n"),
  );

  assert.equal(expense.date, "2026-06-24");
  assert.equal(expense.amount, 250.5);
  assert.equal(expense.type, "expense");
  assert.equal(expense.note, "Oběd");
  assert.equal(expense.counterparty, "Bistro Praha");

  assert.equal(income.type, "income");
  assert.equal(income.amount, 30000);
});

test("univerzální CSV: bez sloupce type rozhodne znaménko částky", () => {
  const [expense, income] = universalParser.parse(
    ["datum;částka", "24.06.2026;-1 250,00", "25.06.2026;500"].join("\n"),
  );

  assert.equal(expense.type, "expense");
  assert.equal(expense.amount, 1250);
  assert.equal(income.type, "income");
});

test("univerzální CSV: sloupec, který neznáme, přeskočí", () => {
  const [row] = universalParser.parse(
    ["date;variableSymbol;amount", "2026-06-24;123456;-99"].join("\n"),
  );

  assert.deepEqual(row, {
    date: "2026-06-24",
    amount: 99,
    type: "expense",
    note: undefined,
    counterparty: undefined,
    currency: undefined,
  });
});

test("univerzální CSV: bez poznámky použije protistranu", () => {
  const [row] = universalParser.parse(
    ["date;amount;counterparty", "2026-06-24;-99;Kavárna"].join("\n"),
  );

  assert.equal(row.note, "Kavárna");
});

test("univerzální CSV: neplatný typ a chybějící datum ohlásí číslo řádku", () => {
  assert.throws(
    () =>
      universalParser.parse(
        ["date;amount;type", "2026-06-24;-99;platba"].join("\n"),
      ),
    /Na řádku 2 má sloupec type neplatnou hodnotu/,
  );

  assert.throws(
    () => universalParser.parse(["date;amount", ";-99"].join("\n")),
    /Na řádku 2 chybí datum/,
  );
});
