import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "@/lib/action-result";
import { TRANSACTION_DATE_RANGE_MESSAGE } from "@/lib/transaction-date";

import { MAX_SAVINGS_GOAL_NAME_LENGTH } from "./constants";
import {
  parseNewSavingsMovementInput,
  parseSavingsGoalInput,
  parseSavingsMovementInput,
} from "./validation";

const VALID_GOAL = {
  name: "  Rezerva  ",
  targetAmount: 50000,
  icon: "other-expense",
  color: "#6965a8",
};

test("cíl: název se ořízne a barva vrátí v zápisu z palety", () => {
  assert.deepEqual(parseSavingsGoalInput(VALID_GOAL), {
    name: "Rezerva",
    targetAmount: 50000,
    icon: "other-expense",
    color: "#6965A8",
  });
});

test("cíl: neplatné hodnoty se odmítnou srozumitelnou chybou", () => {
  for (const override of [
    { name: "" },
    { name: 42 },
    { name: "a".repeat(MAX_SAVINGS_GOAL_NAME_LENGTH + 1) },
    { targetAmount: 0 },
    { targetAmount: "50000" },
    { icon: "neexistuje" },
    { icon: 1 },
    { color: "red" },
  ]) {
    assert.throws(
      () => parseSavingsGoalInput({ ...VALID_GOAL, ...override }),
      ActionError,
      JSON.stringify(override),
    );
  }

  assert.throws(() => parseSavingsGoalInput(undefined), ActionError);
});

test("pohyb: vrátí částku a datum jako půlnoc UTC", () => {
  assert.deepEqual(
    parseSavingsMovementInput({ amount: 1500, date: "2026-12-05" }, "Částka."),
    { amount: 1500, date: new Date("2026-12-05T00:00:00Z") },
  );
});

test("pohyb: neplatná částka nese předanou hlášku, datum vlastní", () => {
  assert.throws(
    () => parseSavingsMovementInput({ amount: -1, date: "2026-12-05" }, "Č."),
    new ActionError("Č."),
  );
  assert.throws(
    () => parseSavingsMovementInput({ amount: 1, date: "5. 12. 2026" }, "Č."),
    new ActionError("Vyber platné datum."),
  );
  assert.throws(
    () => parseSavingsMovementInput({ amount: 1, date: "1999-12-31" }, "Č."),
    new ActionError(TRANSACTION_DATE_RANGE_MESSAGE),
  );
});

test("nový pohyb: druh musí být vklad, nebo výběr a určí hlášku částky", () => {
  assert.equal(
    parseNewSavingsMovementInput({
      type: "withdrawal",
      amount: 200,
      date: "2026-12-05",
    }).type,
    "withdrawal",
  );
  assert.throws(
    () =>
      parseNewSavingsMovementInput({
        type: "expense",
        amount: 200,
        date: "2026-12-05",
      }),
    new ActionError("Neplatný typ pohybu spoření."),
  );
  assert.throws(
    () =>
      parseNewSavingsMovementInput({
        type: "deposit",
        amount: 0,
        date: "2026-12-05",
      }),
    new ActionError("Částka vkladu musí být kladné číslo."),
  );
});
