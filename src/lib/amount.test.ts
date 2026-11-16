import assert from "node:assert/strict";

import test from "node:test";

import {
  formatAmountInput,
  parseAmountInput,
  sanitizeAmountInput,
} from "./amount";

test("přijme celé číslo, desetinnou čárku i tečku", () => {
  assert.equal(parseAmountInput("250"), 250);
  assert.equal(parseAmountInput("250,5"), 250.5);
  assert.equal(parseAmountInput("250.50"), 250.5);
  assert.equal(parseAmountInput("0,99"), 0.99);
});

test("ignoruje mezery kolem a mezi tisíci", () => {
  assert.equal(parseAmountInput("  1 250,50 "), 1250.5);

  // Nedělitelná mezera z českého formátování čísel.
  assert.equal(parseAmountInput("1 250"), 1250);
});

test("odmítne text, který není platná částka", () => {
  for (const value of [
    "",
    "   ",
    "abc",
    "-5",
    "1,2,3",
    "1.250,50",
    "12,345",
    ",5",
    "5,",
    "1e3",
  ]) {
    assert.equal(parseAmountInput(value), null, `hodnota „${value}“`);
  }
});

test("číslo pro úpravu se vypíše s desetinnou čárkou", () => {
  assert.equal(formatAmountInput(1250), "1250");
  assert.equal(formatAmountInput(1250.5), "1250,5");

  // Vypsaná hodnota se musí dát znovu načíst.
  assert.equal(parseAmountInput(formatAmountInput(99.99)), 99.99);
});

test("při psaní se zahodí znaky, které do částky nepatří", () => {
  assert.equal(sanitizeAmountInput("12a,5 Kč"), "12,5 ");
  assert.equal(sanitizeAmountInput("-1 250.5"), "1 250.5");
});
