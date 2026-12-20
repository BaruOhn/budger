import assert from "node:assert/strict";

import test from "node:test";

import { getColorName } from "./color-names";
import { DEFAULT_COLORS } from "./default-colors";

test("každá barva palety má český název", () => {
  for (const color of DEFAULT_COLORS) {
    assert.notEqual(getColorName(color), "Vlastní barva", color);
  }
});

test("na velikosti písmen v hex nezáleží", () => {
  assert.equal(getColorName("#6965a8"), "Fialová");
  assert.equal(getColorName("#6965A8"), "Fialová");
});

test("barva mimo paletu", () => {
  assert.equal(getColorName("#000000"), "Vlastní barva");
});
