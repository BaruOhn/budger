import assert from "node:assert/strict";

import test from "node:test";

import { capitalizeFirstLetter } from "./formatters";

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
