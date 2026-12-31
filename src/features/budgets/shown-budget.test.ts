import assert from "node:assert/strict";
import test from "node:test";

import { findShownBudget } from "./shown-budget";

const oldest = { id: "oldest", pins: [] };
const newer = { id: "newer", pins: [] };
const pinned = { id: "pinned", pins: [{ userId: "u1" }] };

test("připnutý rozpočet má přednost před dřív založeným", () => {
  assert.equal(findShownBudget([oldest, newer, pinned]), pinned);
});

test("bez připnutí se ukáže nejdřív založený rozpočet", () => {
  assert.equal(findShownBudget([oldest, newer]), oldest);
});

test("měsíc bez rozpočtů nevrátí nic", () => {
  assert.equal(findShownBudget([]), null);
});
