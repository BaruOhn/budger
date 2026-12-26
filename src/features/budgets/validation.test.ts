import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "@/lib/action-result";

import { MAX_BUDGET_NAME_LENGTH } from "./constants";
import { parseBudgetInput } from "./validation";

const VALID = {
  name: "  Domácnost  ",
  totalAmount: 10000,
  categoryLimits: { food: 4000, fun: 0, home: 2500.5 },
  color: "#6965a8",
};

test("název se ořízne, nulový limit vynechá a barva vrátí z palety", () => {
  assert.deepEqual(parseBudgetInput(VALID), {
    name: "Domácnost",
    totalAmount: 10000,
    categoryLimits: [
      { categoryId: "food", amount: 4000 },
      { categoryId: "home", amount: 2500.5 },
    ],
    color: "#6965A8",
  });
});

test("bez limitů a barvy vrátí prázdné limity a barvu nechá na akci", () => {
  const parsed = parseBudgetInput({ name: "Jídlo", totalAmount: 500 });

  assert.deepEqual(parsed.categoryLimits, []);
  assert.equal(parsed.color, undefined);
});

test("součet limitů smí být roven rozpočtu i s haléři", () => {
  assert.doesNotThrow(() =>
    parseBudgetInput({
      name: "Haléře",
      totalAmount: 0.3,
      categoryLimits: { a: 0.1, b: 0.2 },
    }),
  );
});

test("neplatné hodnoty se odmítnou srozumitelnou chybou", () => {
  for (const override of [
    { name: "" },
    { name: "   " },
    { name: 42 },
    { name: "a".repeat(MAX_BUDGET_NAME_LENGTH + 1) },
    { totalAmount: 0 },
    { totalAmount: "10000" },
    { categoryLimits: "food" },
    { categoryLimits: [4000] },
    { categoryLimits: { food: -1 } },
    { categoryLimits: { food: "4000" } },
    { categoryLimits: { food: 6000, home: 4000.01 } },
    { color: "red" },
  ]) {
    assert.throws(
      () => parseBudgetInput({ ...VALID, ...override }),
      ActionError,
      JSON.stringify(override),
    );
  }

  assert.throws(() => parseBudgetInput(undefined), ActionError);
});
