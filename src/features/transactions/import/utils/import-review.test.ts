import assert from "node:assert/strict";
import test from "node:test";

import type { EditableImportRow } from "../types";
import {
  buildConfirmRowPayload,
  createEditableImportRow,
  getRowPickerValue,
  parsePickerValue,
  toSavingsGoalPickerValue,
} from "./import-review";

const expenseRow: EditableImportRow = {
  id: "row-1",
  date: "2026-11-05",
  amount: "2 000,50",
  type: "expense",
  note: "Převod",
  categoryId: "category-1",
  savingsGoalId: "",
  tagIds: ["tag-1"],
  repeat: "monthly",
  included: true,
  possibleDuplicate: false,
};

test("hodnota seznamu rozliší kategorii a cíl spoření", () => {
  assert.deepEqual(parsePickerValue("category-1"), {
    categoryId: "category-1",
    savingsGoalId: "",
  });

  assert.deepEqual(parsePickerValue(toSavingsGoalPickerValue("goal-1")), {
    categoryId: "",
    savingsGoalId: "goal-1",
  });

  assert.equal(getRowPickerValue(expenseRow), "category-1");

  assert.equal(
    getRowPickerValue({ ...expenseRow, savingsGoalId: "goal-1" }),
    toSavingsGoalPickerValue("goal-1"),
  );
});

test("řádek s kategorií se odešle jako výdaj se štítky a opakováním", () => {
  assert.deepEqual(buildConfirmRowPayload(expenseRow), {
    id: "row-1",
    amount: 2000.5,
    date: "2026-11-05",
    note: "Převod",
    type: "expense",
    categoryId: "category-1",
    tagIds: ["tag-1"],
    repeat: "monthly",
  });
});

test("odchozí platba do cíle je vklad, příchozí výběr", () => {
  const savingsRow = { ...expenseRow, categoryId: "", savingsGoalId: "goal-1" };

  assert.deepEqual(buildConfirmRowPayload(savingsRow), {
    id: "row-1",
    amount: 2000.5,
    date: "2026-11-05",
    note: "Převod",
    type: "deposit",
    savingsGoalId: "goal-1",
    repeat: "monthly",
  });

  assert.deepEqual(buildConfirmRowPayload({ ...savingsRow, type: "income" }), {
    id: "row-1",
    amount: 2000.5,
    date: "2026-11-05",
    note: "Převod",
    type: "withdrawal",
    savingsGoalId: "goal-1",
    repeat: "none",
  });
});

test("částka se v kontrole importu ukazuje s desetinnou čárkou", () => {
  const row = createEditableImportRow({
    id: "row-1",
    date: "2026-11-05",
    amount: 250.5,
    type: "expense",
    note: null,
    counterparty: null,
    variableSymbol: null,
    categoryId: null,
    savingsGoalId: null,
    tagIds: [],
    repeat: "none",
    excluded: false,
    possibleDuplicate: false,
  });

  assert.equal(row.amount, "250,50");
});

test("navržený cíl spoření předvyplní řádek jako vklad bez kategorie a štítků, opakování zůstane", () => {
  const row = createEditableImportRow({
    id: "row-2",
    date: "2026-11-05",
    amount: 1000,
    type: "expense",
    note: "Spořicí účet 1",
    counterparty: null,
    variableSymbol: null,
    categoryId: "housing",
    savingsGoalId: "goal-1",
    tagIds: ["tag-1"],
    repeat: "monthly",
    excluded: false,
    possibleDuplicate: false,
  });

  assert.equal(row.savingsGoalId, "goal-1");
  assert.equal(row.categoryId, "");
  assert.deepEqual(row.tagIds, []);
  assert.equal(row.repeat, "monthly");
  assert.equal(buildConfirmRowPayload(row).type, "deposit");
});

test("navržený výběr z cíle opakování ztratí", () => {
  const row = createEditableImportRow({
    id: "row-3",
    date: "2026-11-05",
    amount: 500,
    type: "income",
    note: "Spořicí účet 1",
    counterparty: null,
    variableSymbol: null,
    categoryId: null,
    savingsGoalId: "goal-1",
    tagIds: [],
    repeat: "monthly",
    excluded: false,
    possibleDuplicate: false,
  });

  assert.equal(row.repeat, "none");
  assert.equal(buildConfirmRowPayload(row).type, "withdrawal");
});

test("neplatná částka se odešle jako 0, aby ji validace odmítla", () => {
  for (const amount of ["", "12,345", "1,2,3"]) {
    assert.equal(buildConfirmRowPayload({ ...expenseRow, amount }).amount, 0);
  }
});

test("možná duplicita zůstane v importu, jen je označená", () => {
  const row = createEditableImportRow({
    id: "row-3",
    date: "2026-11-05",
    amount: 250,
    type: "expense",
    note: "Albert",
    counterparty: null,
    variableSymbol: null,
    categoryId: "food",
    savingsGoalId: null,
    tagIds: [],
    repeat: "none",
    excluded: false,
    possibleDuplicate: true,
  });

  assert.equal(row.included, true);
  assert.equal(row.possibleDuplicate, true);
});

test("řádek vyřazený a uložený „Dokončit později“ se otevře vyřazený", () => {
  const row = createEditableImportRow({
    id: "row-4",
    date: "2026-11-05",
    amount: 250,
    type: "expense",
    note: "Albert",
    counterparty: null,
    variableSymbol: null,
    categoryId: "food",
    savingsGoalId: null,
    tagIds: [],
    repeat: "none",
    excluded: true,
    possibleDuplicate: false,
  });

  assert.equal(row.included, false);
});
