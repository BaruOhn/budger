import assert from "node:assert/strict";

import test from "node:test";

import { capitalizeFirstLetter, pluralize } from "./formatters";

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

test("tvar slova podle počtu", () => {
  const word = (count: number) =>
    pluralize(count, "transakce", "transakce", "transakcí");

  assert.equal(word(1), "transakce");
  assert.equal(word(3), "transakce");
  assert.equal(word(0), "transakcí");
  assert.equal(word(5), "transakcí");
  assert.equal(pluralize(4, "rozpočet", "rozpočty", "rozpočtů"), "rozpočty");
});
