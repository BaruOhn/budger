import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "@/lib/action-result";

import { MAX_RECURRING_TRANSACTION_NAME_LENGTH } from "./constants";
import {
  parseRecurringDepositInput,
  parseRecurringTransactionInput,
} from "./validation";

const VALID_SCHEDULE = {
  amount: 12000,
  frequency: "monthly",
  nextDate: "2027-01-15",
};

const VALID_PAYMENT = {
  ...VALID_SCHEDULE,
  name: "  Nájem  ",
  type: "expense",
  categoryId: "c1",
  tagIds: ["t1", "t1", "t2"],
};

test("platba: název se ořízne, štítky bez duplicit a data jako půlnoc UTC", () => {
  assert.deepEqual(
    parseRecurringTransactionInput({ ...VALID_PAYMENT, endsAt: "2027-12-15" }),
    {
      amount: 12000,
      frequency: "monthly",
      nextDate: new Date("2027-01-15T00:00:00Z"),
      endsAt: new Date("2027-12-15T00:00:00Z"),
      name: "Nájem",
      type: "expense",
      categoryId: "c1",
      tagIds: ["t1", "t2"],
    },
  );
});

test("ukončení: undefined zachová, null znamená bez ukončení", () => {
  assert.equal(parseRecurringTransactionInput(VALID_PAYMENT).endsAt, undefined);
  assert.equal(
    parseRecurringTransactionInput({ ...VALID_PAYMENT, endsAt: null }).endsAt,
    null,
  );
});

test("platba: neplatné hodnoty se odmítnou srozumitelnou chybou", () => {
  for (const override of [
    { name: "" },
    { name: 42 },
    { name: "a".repeat(MAX_RECURRING_TRANSACTION_NAME_LENGTH + 1) },
    { type: "deposit" },
    { categoryId: "" },
    { categoryId: 5 },
    { tagIds: "t1" },
    { tagIds: [1] },
    { amount: 0 },
    { amount: "12000" },
    { frequency: "hourly" },
    { nextDate: "2027-02-30" },
    { nextDate: 20270115 },
    { endsAt: "15. 12. 2027" },
  ]) {
    assert.throws(
      () => parseRecurringTransactionInput({ ...VALID_PAYMENT, ...override }),
      ActionError,
      JSON.stringify(override),
    );
  }

  assert.throws(() => parseRecurringTransactionInput(undefined), ActionError);
});

test("vklad: vrátí cíl a harmonogram, bez cíle se odmítne", () => {
  assert.equal(
    parseRecurringDepositInput({ ...VALID_SCHEDULE, goalId: "g1" }).goalId,
    "g1",
  );

  for (const goalId of [undefined, "", 7]) {
    assert.throws(
      () => parseRecurringDepositInput({ ...VALID_SCHEDULE, goalId }),
      new ActionError("Vyber cíl spoření."),
    );
  }
});
