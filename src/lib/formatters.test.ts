import assert from "node:assert/strict";
import test from "node:test";

import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCount,
  formatCurrency,
  formatSignedCurrency,
} from "./formatters";

test("první písmeno je velké i u českých znaků", () => {
  assert.equal(
    capitalizeFirstLetter("úterý 3. listopadu"),
    "Úterý 3. listopadu",
  );

  assert.equal(capitalizeFirstLetter("čtvrtek"), "Čtvrtek");

  assert.equal(capitalizeFirstLetter("Už velké"), "Už velké");
});

test("prázdný text zůstane prázdný", () => {
  assert.equal(capitalizeFirstLetter(""), "");
});

test("počet se slovem ve správném tvaru", () => {
  const budgets = (count: number) =>
    formatCount(count, "rozpočet", "rozpočty", "rozpočtů");

  assert.equal(budgets(0), "0 rozpočtů");
  assert.equal(budgets(1), "1 rozpočet");
  assert.equal(budgets(2), "2 rozpočty");
  assert.equal(budgets(4), "4 rozpočty");
  assert.equal(budgets(5), "5 rozpočtů");
  assert.equal(budgets(22), "22 rozpočtů");
});

// Intl odděluje tisíce i měnu nedělitelnou mezerou; v testu obyčejná.
const plain = (text: string) => text.replace(/\s/g, " ");

test("částka s haléři jen tehdy, když nějaké má", () => {
  assert.equal(plain(formatCurrency(1250)), "1 250 Kč");
  assert.equal(plain(formatCurrency(80.5)), "80,50 Kč");
  assert.equal(plain(formatCurrency(-550.5)), "-550,50 Kč");

  // Chyba desetinných čísel (0,1 + 0,2) nesmí přidat haléře.
  assert.equal(plain(formatCurrency(0.1 + 0.2 + 99.7)), "100 Kč");
});

test("popisek osy grafu je vždy bez haléřů", () => {
  assert.equal(plain(formatAxisCurrency(10000)), "10 000 Kč");
});

test("částka se znaménkem jako v seznamech", () => {
  assert.equal(plain(formatSignedCurrency(1000)), "+ 1 000 Kč");
  assert.equal(plain(formatSignedCurrency(-550.5)), "− 550,50 Kč");
  assert.equal(plain(formatSignedCurrency(0)), "0 Kč");
});
