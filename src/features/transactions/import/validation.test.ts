import assert from "node:assert/strict";
import test from "node:test";

import {
  canRepeatImportRow,
  parseImportDraftRows,
  validateConfirmTransactionImportRows,
} from "./validation";

const validRow = {
  id: "row-1",

  amount: 299.9,

  type: "expense",

  date: "2026-07-20",

  note: " Spotify ",

  categoryId: "category-1",

  tagIds: ["tag-1", "tag-1", "tag-2"],

  repeat: "monthly",
};

test("platný potvrzovací řádek je normalizován", () => {
  const result = validateConfirmTransactionImportRows([validRow]);

  assert.deepEqual(result, [
    {
      ...validRow,

      note: "Spotify",

      tagIds: ["tag-1", "tag-2"],
    },
  ]);
});

test("neplatné kalendářní datum je odmítnuto", () => {
  assert.throws(
    () =>
      validateConfirmTransactionImportRows([
        {
          ...validRow,

          date: "2026-02-30",
        },
      ]),

    /Datum/,
  );
});

test("nulová částka je odmítnuta", () => {
  assert.throws(
    () =>
      validateConfirmTransactionImportRows([
        {
          ...validRow,

          amount: 0,
        },
      ]),

    /Částka/,
  );
});

test("neplatný typ transakce je odmítnut", () => {
  assert.throws(
    () =>
      validateConfirmTransactionImportRows([
        {
          ...validRow,

          type: "transfer",
        },
      ]),

    /Neplatný typ transakce/,
  );
});

test("neplatná frekvence je odmítnuta", () => {
  assert.throws(
    () =>
      validateConfirmTransactionImportRows([
        {
          ...validRow,

          repeat: "daily",
        },
      ]),

    /frekvence importované transakce/i,
  );
});

test("stejný řádek importu nelze odeslat dvakrát", () => {
  assert.throws(
    () => validateConfirmTransactionImportRows([validRow, { ...validRow }]),

    /odeslán vícekrát/,
  );
});

const depositRow = {
  id: "row-2",
  amount: 2000,
  type: "deposit",
  date: "2026-07-21",
  note: " Spořicí účet ",
  savingsGoalId: "goal-1",
  repeat: "monthly",
};

test("vklad do cíle projde bez kategorie a štítků, s opakováním", () => {
  assert.deepEqual(validateConfirmTransactionImportRows([depositRow]), [
    { ...depositRow, note: "Spořicí účet" },
  ]);
});

test("vklad nebo výběr bez cíle je odmítnut", () => {
  assert.throws(
    () =>
      validateConfirmTransactionImportRows([
        { ...depositRow, type: "withdrawal", savingsGoalId: "" },
      ]),

    /cíl spoření/,
  );
});

test("vklad nesmí mít kategorii ani štítky", () => {
  for (const extra of [{ categoryId: "category-1" }, { tagIds: [] }]) {
    assert.throws(
      () => validateConfirmTransactionImportRows([{ ...depositRow, ...extra }]),

      /nemůže mít kategorii ani štítky/,
    );
  }
});

test("výběr z cíle nesmí mít opakování", () => {
  const withdrawalRow = { ...depositRow, type: "withdrawal" };

  assert.throws(
    () => validateConfirmTransactionImportRows([withdrawalRow]),

    /Výběr na řádku 1 nemůže mít opakování/,
  );

  assert.equal(
    validateConfirmTransactionImportRows([
      { ...withdrawalRow, repeat: "none" },
    ])[0]?.repeat,
    "none",
  );
});

test("opakovat jde příjem, výdaj a vklad, ne výběr", () => {
  assert.equal(canRepeatImportRow({ savingsGoalId: "", type: "income" }), true);
  assert.equal(
    canRepeatImportRow({ savingsGoalId: null, type: "expense" }),
    true,
  );
  assert.equal(
    canRepeatImportRow({ savingsGoalId: "goal-1", type: "expense" }),
    true,
  );
  assert.equal(
    canRepeatImportRow({ savingsGoalId: "goal-1", type: "income" }),
    false,
  );
  assert.equal(
    canRepeatImportRow({ savingsGoalId: "goal-1", type: null }),
    false,
  );
});

test("výdaj nesmí mít cíl spoření", () => {
  assert.throws(
    () =>
      validateConfirmTransactionImportRows([
        { ...validRow, savingsGoalId: "goal-1" },
      ]),

    /nemůže mít cíl spoření/,
  );
});

test("rozpracovaný import: neplatné hodnoty se jen neuloží", () => {
  const [row] = parseImportDraftRows([
    {
      id: "row-1",
      date: "2026-02-30",
      amount: "abc",
      type: "deposit",
      note: "  Albert  ",
      categoryId: "",
      savingsGoalId: "goal-1",
      tagIds: ["tag-1", "tag-1", "", 5],
      repeat: "daily",
      excluded: true,
    },
  ]);

  assert.deepEqual(row, {
    id: "row-1",
    date: null,
    amount: null,
    type: null,
    note: "Albert",
    categoryId: null,
    savingsGoalId: "goal-1",
    tagIds: ["tag-1"],
    repeat: "none",
    excluded: true,
  });
});

test("rozpracovaný import: řádek odeslaný dvakrát se odmítne", () => {
  assert.throws(
    () => parseImportDraftRows([{ id: "row-1" }, { id: "row-1" }]),
    /vícekrát/,
  );
});
