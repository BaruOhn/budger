import assert from "node:assert/strict";
import test from "node:test";

import {
  INVALID_AMOUNT_MESSAGE,
  MAX_MONEY_AMOUNT,
  formatAmountInput,
  isMoneyAmount,
  isSignedMoneyAmount,
  parseAmountInput,
  parseSignedAmountInput,
  positiveAmountError,
  roundMoneyAmount,
  sanitizeAmountInput,
  sanitizeSignedAmountInput,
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
  assert.equal(formatAmountInput(1250.5), "1250,50");

  // Vypsaná hodnota se musí dát znovu načíst.
  assert.equal(parseAmountInput(formatAmountInput(99.99)), 99.99);
});

test("serverová kontrola přijme kladnou částku s haléři", () => {
  for (const value of [0.01, 0.07, 250, 1250.5, 99.99, MAX_MONEY_AMOUNT]) {
    assert.equal(isMoneyAmount(value), true, `hodnota ${value}`);
  }
});

test("serverová kontrola odmítne neplatné hodnoty", () => {
  for (const value of [
    0,
    -5,
    12.345,
    0.1 + 0.2,
    MAX_MONEY_AMOUNT + 1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    "250",
    null,
    undefined,
  ]) {
    assert.equal(isMoneyAmount(value), false, `hodnota ${String(value)}`);
  }
});

test("nula projde jen s allowZero", () => {
  assert.equal(isMoneyAmount(0, { allowZero: true }), true);
  assert.equal(isMoneyAmount(-1, { allowZero: true }), false);
});

test("zaokrouhlení na haléře", () => {
  assert.equal(roundMoneyAmount(12.345), 12.35);
  assert.equal(roundMoneyAmount(0.1 + 0.2), 0.3);
  assert.equal(roundMoneyAmount(250), 250);
});

test("při psaní se zahodí znaky, které do částky nepatří", () => {
  assert.equal(sanitizeAmountInput("12a,5 Kč"), "12,5 ");
  assert.equal(sanitizeAmountInput("-1 250.5"), "1 250.5");
});

test("částka se znaménkem přijme mínus i typografické „−“", () => {
  assert.equal(parseSignedAmountInput("-1 250,50"), -1250.5);
  assert.equal(parseSignedAmountInput("−300"), -300);
  assert.equal(parseSignedAmountInput("300"), 300);
  assert.equal(parseSignedAmountInput("-0"), 0);
  assert.equal(parseSignedAmountInput("-"), null);
  assert.equal(parseSignedAmountInput("--5"), null);
  assert.equal(parseSignedAmountInput("5-"), null);
});

test("pole částky se znaménkem nechá mínus jen na začátku", () => {
  assert.equal(sanitizeSignedAmountInput("−1 2a0-"), "-1 20");
  assert.equal(sanitizeSignedAmountInput("12-3"), "123");
  assert.equal(sanitizeSignedAmountInput("--5"), "-5");
});

test("serverová kontrola částky se znaménkem", () => {
  assert.equal(isSignedMoneyAmount(-1250.5), true);
  assert.equal(isSignedMoneyAmount(0), true);
  assert.equal(isSignedMoneyAmount(-MAX_MONEY_AMOUNT), true);
  assert.equal(isSignedMoneyAmount(-MAX_MONEY_AMOUNT - 1), false);
  assert.equal(isSignedMoneyAmount(-12.345), false);
  assert.equal(isSignedMoneyAmount(Number.NaN), false);
  assert.equal(isSignedMoneyAmount("-5"), false);
});

test("chyba kladné částky: neplatná, nulová a platná", () => {
  assert.equal(positiveAmountError(null), INVALID_AMOUNT_MESSAGE);
  assert.equal(positiveAmountError(0), "Zadej částku vyšší než nula.");
  assert.equal(positiveAmountError(parseAmountInput("1 250,50")), null);
});
