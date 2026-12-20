import assert from "node:assert/strict";

import test from "node:test";

import {
  containsKeyword,
  suggestImportTags,
  suggestImportTarget,
} from "./auto-categorize";
import {
  buildImportTagHistory,
  buildImportTargetHistory,
} from "./category-history";

// Kategorie z návrhu (pro testy pravidel a historie kategorií).
const autoCategorizeImportRow = (
  ...args: Parameters<typeof suggestImportTarget>
) => suggestImportTarget(...args).categoryId;

const buildCategoryHistory = (
  transactions: {
    type: string;
    note: string;
    categoryId: string;
    date: Date;
  }[],
) =>
  buildImportTargetHistory(
    transactions.map((transaction) => ({
      ...transaction,
      savingsGoalId: null,
    })),
  );

const CATEGORIES = [
  { id: "housing", name: "Bydlení", type: "expense" },
  { id: "subscriptions", name: "Předplatné", type: "expense" },
  { id: "groceries", name: "Potraviny", type: "expense" },
  { id: "sport", name: "Sport", type: "expense" },
  { id: "gifts", name: "Dárky", type: "expense" },
  { id: "salary", name: "Výplata", type: "income" },
];

const expense = (note: string, counterparty?: string) => ({
  type: "expense" as const,
  note,
  counterparty,
});

test("Spotify je Předplatné, ne Bydlení (dřív „obi“ z „Mobilní aplikace“)", () => {
  assert.equal(
    autoCategorizeImportRow(expense("Spotify P2A1B3"), CATEGORIES),
    "subscriptions",
  );
});

test("klíčová slova se hledají jako celá slova, ne uprostřed slova", () => {
  const words = "platba mobilni aplikace zbytek splatky".split(" ");

  assert.equal(containsKeyword(words, "obi"), false);
  assert.equal(containsKeyword(words, "byt"), false);
  assert.equal(
    autoCategorizeImportRow(expense("Mobilní aplikace – zbytek"), CATEGORIES),
    null,
  );
});

test("delší klíčová slova smí mít koncovku (skloňování)", () => {
  assert.equal(containsKeyword(["najemne", "za", "prosinec"], "nájem"), true);
  assert.equal(containsKeyword(["lidl", "dekuje"], "lidl"), true);
  assert.equal(containsKeyword(["dr", "max", "lekarna"], "dr max"), true);
});

test("při víc shodách vyhraje konkrétnější (delší) klíčové slovo", () => {
  // „sport“ (Sport) i „spotify“ – Spotify je konkrétnější.
  assert.equal(
    autoCategorizeImportRow(expense("Spotify sport playlist"), CATEGORIES),
    "subscriptions",
  );
});

test("hledá se i v protistraně, typ musí sedět", () => {
  assert.equal(
    autoCategorizeImportRow(
      expense("Platba kartou", "LIDL Olomouc"),
      CATEGORIES,
    ),
    "groceries",
  );
  assert.equal(
    autoCategorizeImportRow(
      { type: "income", note: "Lidl vratka", counterparty: undefined },
      CATEGORIES,
    ),
    null,
  );
});

test("historie má přednost před pravidly a ignoruje čísla v poznámce", () => {
  const history = buildCategoryHistory([
    {
      type: "expense",
      note: "Baru Spotify 11/2026",
      categoryId: "gifts",
      date: new Date("2026-11-05"),
    },
  ]);

  assert.equal(
    autoCategorizeImportRow(
      expense("Baru Spotify 12/2026"),
      CATEGORIES,
      [],
      history,
    ),
    "gifts",
  );
});

test("historie s archivovanou (nenabízenou) kategorií se přeskočí", () => {
  const history = buildCategoryHistory([
    {
      type: "expense",
      note: "Spotify",
      categoryId: "archived-category",
      date: new Date("2026-11-05"),
    },
  ]);

  assert.equal(
    autoCategorizeImportRow(expense("Spotify"), CATEGORIES, [], history),
    "subscriptions",
  );
});

test("historie vybere nejčastější kategorii, při shodě tu poslední", () => {
  const history = buildCategoryHistory([
    {
      type: "expense",
      note: "Kavárna",
      categoryId: "gifts",
      date: new Date("2026-01-01"),
    },
    {
      type: "expense",
      note: "Kavárna",
      categoryId: "groceries",
      date: new Date("2026-02-01"),
    },
    {
      type: "expense",
      note: "Kavárna",
      categoryId: "groceries",
      date: new Date("2026-03-01"),
    },
    {
      type: "expense",
      note: "Kiosek",
      categoryId: "gifts",
      date: new Date("2026-01-01"),
    },
    {
      type: "expense",
      note: "Kiosek",
      categoryId: "groceries",
      date: new Date("2026-05-01"),
    },
  ]);

  assert.equal(history.get("expense:kavarna")?.categoryId, "groceries");
  assert.equal(history.get("expense:kiosek")?.categoryId, "groceries");
});

test("převod na spořicí účet navrhne cíl spoření z historie (vklad)", () => {
  const history = buildImportTargetHistory([
    {
      type: "deposit",
      note: "Spořicí účet 1",
      categoryId: null,
      savingsGoalId: "goal-reserve",
      date: new Date("2026-11-01"),
    },
  ]);

  assert.deepEqual(
    suggestImportTarget(
      expense("Spořicí účet 1"),
      CATEGORIES,
      ["goal-reserve"],
      history,
    ),
    { categoryId: null, savingsGoalId: "goal-reserve" },
  );
});

test("výběr ze spoření se učí jako příchozí platba", () => {
  const history = buildImportTargetHistory([
    {
      type: "withdrawal",
      note: "Spořicí účet 1",
      categoryId: null,
      savingsGoalId: "goal-reserve",
      date: new Date("2026-11-01"),
    },
  ]);

  assert.equal(
    history.get("income:sporici ucet")?.savingsGoalId,
    "goal-reserve",
  );
  assert.equal(history.get("expense:sporici ucet"), undefined);
});

test("smazaný cíl spoření se z historie nenavrhne", () => {
  const history = buildImportTargetHistory([
    {
      type: "deposit",
      note: "Spořicí účet 1",
      categoryId: null,
      savingsGoalId: "deleted-goal",
      date: new Date("2026-11-01"),
    },
  ]);

  assert.deepEqual(
    suggestImportTarget(expense("Spořicí účet 1"), CATEGORIES, [], history),
    { categoryId: null, savingsGoalId: null },
  );
});

const NO_GOAL = { categoryId: "groceries", savingsGoalId: null };

const pastPayment = (note: string, tagIds: string[], type = "expense") => ({
  type,
  note,
  tagIds,
});

const ACTIVE_TAGS = new Set(["card", "online", "trip"]);

test("navrhnou se štítky většiny plateb se stejnou poznámkou", () => {
  const history = buildImportTagHistory(
    [
      pastPayment("Spotify 10/2026", ["online", "card"]),
      pastPayment("Spotify 11/2026", ["online"]),
      pastPayment("spotify", ["online", "card", "trip"]),
    ],
    ACTIVE_TAGS,
  );

  assert.deepEqual(
    suggestImportTags(expense("SPOTIFY 12/2026"), NO_GOAL, history),
    ["online", "card"],
  );
  assert.deepEqual(suggestImportTags(expense("Netflix"), NO_GOAL, history), []);
});

test("přesně polovina plateb nestačí a platby bez štítku se počítají", () => {
  const history = buildImportTagHistory(
    [pastPayment("Lidl", ["trip"]), pastPayment("Lidl", [])],
    ACTIVE_TAGS,
  );

  assert.deepEqual(suggestImportTags(expense("Lidl"), NO_GOAL, history), []);
});

test("archivovaný štítek se nenavrhne", () => {
  const history = buildImportTagHistory(
    [pastPayment("Lidl", ["archived", "card"])],
    ACTIVE_TAGS,
  );

  assert.deepEqual(suggestImportTags(expense("Lidl"), NO_GOAL, history), [
    "card",
  ]);
});

test("příjem a výdaj se stejnou poznámkou mají vlastní štítky", () => {
  const history = buildImportTagHistory(
    [pastPayment("Alza", ["online"], "expense")],
    ACTIVE_TAGS,
  );

  assert.deepEqual(
    suggestImportTags(
      { type: "income", note: "Alza", counterparty: undefined },
      NO_GOAL,
      history,
    ),
    [],
  );
});

test("řádek navržený jako vklad do spoření štítky nedostane", () => {
  const history = buildImportTagHistory(
    [
      pastPayment("Převod", ["card"]),
      // Pohyb spoření se do většiny nepočítá.
      pastPayment("Převod", [], "deposit"),
    ],
    ACTIVE_TAGS,
  );

  assert.deepEqual(suggestImportTags(expense("Převod"), NO_GOAL, history), [
    "card",
  ]);
  assert.deepEqual(
    suggestImportTags(
      expense("Převod"),
      { categoryId: null, savingsGoalId: "goal-reserve" },
      history,
    ),
    [],
  );
});
