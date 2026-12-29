import assert from "node:assert/strict";
import test from "node:test";

import {
  applyPickerValue,
  buildConfirmRowPayload,
  buildDraftRowPayload,
  createEditableImportRow,
  filterImportRows,
  getCommonRowType,
  getRowPickerValue,
  parsePickerValue,
  summarizeImportRows,
  toggleRowTag,
  toSavingsGoalPickerValue,
} from "./import-review";
import type { EditableImportRow } from "./types";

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
    categoryId: "food",
    savingsGoalId: null,
    tagIds: [],
    repeat: "none",
    excluded: true,
    possibleDuplicate: false,
  });

  assert.equal(row.included, false);
});

test("volba cíle zruší kategorii a štítky, opakování nechá jen vkladu", () => {
  const goal = toSavingsGoalPickerValue("goal-1");

  assert.deepEqual(applyPickerValue(expenseRow, goal), {
    ...expenseRow,
    categoryId: "",
    savingsGoalId: "goal-1",
    tagIds: [],
  });
  assert.equal(
    applyPickerValue({ ...expenseRow, type: "income" }, goal).repeat,
    "none",
  );
});

test("volba kategorie zruší cíl a zbytek řádku nechá", () => {
  const savingsRow = { ...expenseRow, categoryId: "", savingsGoalId: "goal-1" };

  assert.deepEqual(applyPickerValue(savingsRow, "category-1"), expenseRow);
});

test("štítek se kliknutím přidá a dalším odebere", () => {
  const added = toggleRowTag(expenseRow, "tag-2");

  assert.deepEqual(added.tagIds, ["tag-1", "tag-2"]);
  assert.deepEqual(toggleRowTag(added, "tag-1").tagIds, ["tag-2"]);
});

const reviewRows: EditableImportRow[] = [
  { ...expenseRow, id: "nájem", note: "Nájem", categoryId: "housing" },
  { ...expenseRow, id: "bez-kategorie", note: "Albert", categoryId: "" },
  {
    ...expenseRow,
    id: "vyřazený",
    note: "Poplatek",
    categoryId: "",
    included: false,
    possibleDuplicate: true,
  },
  {
    ...expenseRow,
    id: "vklad",
    note: "Převod",
    categoryId: "",
    savingsGoalId: "goal-1",
  },
  {
    ...expenseRow,
    id: "výplata",
    note: "Mzda",
    type: "income",
    categoryId: "salary",
    possibleDuplicate: true,
  },
];

function filteredIds(
  filters: Partial<Parameters<typeof filterImportRows>[1]>,
): string[] {
  return filterImportRows(
    reviewRows,
    { type: "all", status: "all", search: "", ...filters },
    {
      categoryById: new Map([
        ["housing", { name: "Bydlení" }],
        ["salary", { name: "Příjem ze zaměstnání" }],
      ]),
      savingsGoalById: new Map([["goal-1", { name: "Dovolená" }]]),
    },
  ).map((row) => row.id);
}

test("souhrn: vyřazenému řádku ani vkladu kategorie nechybí", () => {
  assert.deepEqual(summarizeImportRows(reviewRows), {
    includedRows: 4,
    skippedRows: 1,
    missingCategories: 1,
    possibleDuplicates: 2,
  });
});

test("filtr typu: vklad patří do Spoření, ne do výdajů", () => {
  assert.equal(filteredIds({}).length, reviewRows.length);
  assert.deepEqual(filteredIds({ type: "expense" }), [
    "nájem",
    "bez-kategorie",
    "vyřazený",
  ]);
  assert.deepEqual(filteredIds({ type: "income" }), ["výplata"]);
  assert.deepEqual(filteredIds({ type: "savings" }), ["vklad"]);
});

test("filtr stavu ukáže tolik řádků, kolik uvádí souhrn", () => {
  const summary = summarizeImportRows(reviewRows);
  const missing = filteredIds({ status: "missing-category" });
  const duplicates = filteredIds({ status: "possible-duplicate" });
  const excluded = filteredIds({ status: "excluded" });

  assert.deepEqual(missing, ["bez-kategorie"]);
  assert.deepEqual(duplicates, ["vyřazený", "výplata"]);
  assert.deepEqual(excluded, ["vyřazený"]);
  assert.equal(missing.length, summary.missingCategories);
  assert.equal(duplicates.length, summary.possibleDuplicates);
  assert.equal(excluded.length, summary.skippedRows);
});

test("hledání najde poznámku, kategorii, cíl i částku a kombinuje se s typem", () => {
  assert.deepEqual(filteredIds({ search: "albert" }), ["bez-kategorie"]);
  assert.deepEqual(filteredIds({ search: "bydleni" }), ["nájem"]);
  assert.deepEqual(filteredIds({ search: "dovolena" }), ["vklad"]);
  assert.equal(filteredIds({ search: "000,50" }).length, reviewRows.length);
  assert.deepEqual(filteredIds({ search: "dovolena", type: "expense" }), []);
});

test("společný typ má jen výběr samých výdajů nebo příjmů", () => {
  const [rent, albert, , , salary] = reviewRows;

  assert.equal(getCommonRowType([rent, albert]), "expense");
  assert.equal(getCommonRowType([salary]), "income");
  assert.equal(getCommonRowType([rent, salary]), null);
  assert.equal(getCommonRowType([]), null);
});

test("„Dokončit později“ uloží i vyřazený a nedokončený řádek", () => {
  assert.deepEqual(
    buildDraftRowPayload({
      ...expenseRow,
      amount: "",
      categoryId: "",
      included: false,
    }),
    {
      id: "row-1",
      date: "2026-11-05",
      amount: null,
      type: "expense",
      note: "Převod",
      categoryId: null,
      savingsGoalId: null,
      tagIds: ["tag-1"],
      repeat: "monthly",
      excluded: true,
    },
  );
});
