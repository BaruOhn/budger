import assert from "node:assert/strict";

import test from "node:test";

import { areFirstStepsDone, getFirstSteps } from "./first-steps";

const EMPTY = {
  hasTransaction: false,
  hasBudget: false,
  hasSavingsGoal: false,
  hasRecurring: false,
};

test("nová peněženka má čtyři nesplněné kroky v pevném pořadí", () => {
  const steps = getFirstSteps("w1", EMPTY);

  assert.deepEqual(
    steps.map((step) => [step.id, step.done]),
    [
      ["transaction", false],
      ["budget", false],
      ["savings-goal", false],
      ["recurring", false],
    ],
  );

  assert.equal(areFirstStepsDone(EMPTY), false);
});

test("krok se odškrtne podle obsahu peněženky", () => {
  const steps = getFirstSteps("w1", {
    ...EMPTY,
    hasTransaction: true,
    hasSavingsGoal: true,
  });

  assert.deepEqual(
    steps.filter((step) => step.done).map((step) => step.id),
    ["transaction", "savings-goal"],
  );
});

test("odkazy vedou do zvolené peněženky", () => {
  const steps = getFirstSteps("abc", EMPTY);

  assert.ok(steps.every((step) => step.href.startsWith("/abc/")));
});

test("odkaz v nápovědě je její součástí a vede na nahrání výpisu", () => {
  for (const step of getFirstSteps("abc", EMPTY)) {
    if (step.hintLink) {
      assert.ok(step.hint.includes(step.hintLink.text));
    }
  }

  const transaction = getFirstSteps("abc", EMPTY)[0];

  assert.equal(transaction.hintLink?.href, "/abc/transakce/import");
});

test("karta zmizí až po splnění všech kroků", () => {
  assert.equal(
    areFirstStepsDone({ ...EMPTY, hasTransaction: true, hasBudget: true }),
    false,
  );

  assert.equal(
    areFirstStepsDone({
      hasTransaction: true,
      hasBudget: true,
      hasSavingsGoal: true,
      hasRecurring: true,
    }),
    true,
  );
});
