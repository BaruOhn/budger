import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "@/lib/action-result";

import { MAX_CATEGORY_NAME_LENGTH } from "./constants";
import { parseCategoryInput } from "./validation";

const VALID = {
  name: "  Jídlo  ",
  type: "expense",
  icon: "other-expense",
  color: "#6965a8",
};

test("název se ořízne a barva vrátí v zápisu z palety", () => {
  assert.deepEqual(parseCategoryInput(VALID), {
    name: "Jídlo",
    type: "expense",
    icon: "other-expense",
    color: "#6965A8",
  });
});

test("chybějící nebo moc dlouhý název se odmítne", () => {
  for (const name of [
    "",
    "   ",
    null,
    42,
    "a".repeat(MAX_CATEGORY_NAME_LENGTH + 1),
  ]) {
    assert.throws(() => parseCategoryInput({ ...VALID, name }), ActionError);
  }
});

test("neplatný typ, ikona nebo barva se odmítne", () => {
  for (const override of [
    { type: "deposit" },
    { icon: "neexistuje" },
    { icon: 1 },
    { color: "#123456" },
  ]) {
    assert.throws(
      () => parseCategoryInput({ ...VALID, ...override }),
      ActionError,
    );
  }
});

test("chybějící vstup se odmítne srozumitelnou chybou", () => {
  assert.throws(() => parseCategoryInput(undefined), ActionError);
});
