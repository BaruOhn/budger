import assert from "node:assert/strict";

import test from "node:test";

import {
  EMPTY_FILTERS,
  filterTransactionGroups,
  hasActiveFilters,
  matchesFilters,
  matchesType,
  pruneHiddenSelection,
  totalsByCategory,
  totalsByGoal,
  type ChartType,
} from "./filter-transactions";

import type {
  CategorizedTransactionItem,
  TransactionGroup,
  TransactionItem,
} from "./types";

function item(
  id: string,
  overrides: Partial<CategorizedTransactionItem> = {},
): CategorizedTransactionItem {
  return {
    id,
    title: id,
    amount: -100,
    rawAmount: 100,
    type: "expense",
    category: "Jídlo",
    categoryId: "food",
    categoryColor: "#000000",
    icon: "other" as TransactionItem["icon"],
    note: "",
    date: "2026-11-01",
    tagIds: [],
    excludedBudgetIds: [],
    tags: [],
    savingsGoalName: null,
    author: null,
    ...overrides,
  };
}

const lunch = item("lunch", { tagIds: ["work"] });
const ticket = item("ticket", {
  categoryId: "transport",
  category: "Doprava",
  tagIds: ["holiday"],
});
const hotel = item("hotel", {
  categoryId: "housing",
  category: "Bydlení",
  rawAmount: 2000,
  tagIds: ["holiday"],
});
const salary = item("salary", {
  type: "income",
  categoryId: "salary",
  category: "Mzda",
  rawAmount: 30000,
});

test("bez filtrů projde vše", () => {
  const filters = { categoryIds: [], tagIds: [], goalIds: [], authorIds: [] };

  assert.ok(
    [lunch, ticket, hotel, salary].every((i) => matchesFilters(i, filters)),
  );
});

test("více kategorií se kombinuje přes „nebo“", () => {
  const filters = {
    categoryIds: ["food", "transport"],
    tagIds: [],
    goalIds: [],
    authorIds: [],
  };

  assert.deepEqual(
    [lunch, ticket, hotel]
      .filter((i) => matchesFilters(i, filters))
      .map((i) => i.id),
    ["lunch", "ticket"],
  );
});

test("kategorie a štítek se kombinují přes „a zároveň“", () => {
  const filters = {
    categoryIds: ["food", "transport"],
    tagIds: ["holiday"],
    goalIds: [],
    authorIds: [],
  };

  assert.deepEqual(
    [lunch, ticket, hotel]
      .filter((i) => matchesFilters(i, filters))
      .map((i) => i.id),
    ["ticket"],
  );
});

test("filtr vynechá dny, ve kterých nic nezbylo", () => {
  const groups: TransactionGroup[] = [
    { id: "2026-11-02", dateLabel: "2. 11.", items: [lunch] },
    { id: "2026-11-01", dateLabel: "1. 11.", items: [ticket, salary] },
  ];

  const result = filterTransactionGroups(groups, {
    categoryIds: [],
    tagIds: ["holiday"],
    goalIds: [],
    authorIds: [],
  });

  assert.equal(result.length, 1);
  assert.deepEqual(
    result[0].items.map((i) => i.id),
    ["ticket"],
  );
});

test("součty podle kategorií pro jeden typ", () => {
  const items = [lunch, ticket, hotel, salary];

  assert.deepEqual(
    totalsByCategory(items, "expense").map((c) => [c.categoryId, c.amount]),
    [
      ["housing", 2000],
      ["food", 100],
      ["transport", 100],
    ],
  );
});

const deposit: TransactionItem = {
  ...item("deposit"),
  type: "deposit",
  amount: -500,
  rawAmount: 500,
  category: "Vklad do spoření",
  categoryId: null,
  savingsGoalName: "Auto",
  savingsGoalDeleted: false,
  savingsGoalId: "goal-auto",
  savingsGoalColor: "#000000",
};

test("vklad do spoření nemá kategorii: filtr kategorie ho skryje", () => {
  assert.equal(
    matchesFilters(deposit, {
      categoryIds: [],
      tagIds: [],
      goalIds: [],
      authorIds: [],
    }),
    true,
  );
  assert.equal(
    matchesFilters(deposit, {
      categoryIds: ["food"],
      tagIds: [],
      goalIds: [],
      authorIds: [],
    }),
    false,
  );
});

test("vklad do spoření se do součtů výdajů podle kategorií nepočítá", () => {
  assert.deepEqual(
    totalsByCategory([lunch, deposit], "expense").map((c) => [
      c.categoryId,
      c.amount,
    ]),
    [["food", 100]],
  );
});

const withdrawal: TransactionItem = {
  ...deposit,
  id: "withdrawal",
  type: "withdrawal",
  amount: 200,
  rawAmount: 200,
  category: "Výběr ze spoření",
};

const holidayDeposit: TransactionItem = {
  ...deposit,
  id: "holiday-deposit",
  rawAmount: 400,
  savingsGoalId: "holiday",
  savingsGoalName: "Dovolená",
};

test("graf Spoření patří jen vklady a výběry, výdajům a příjmům jejich typ", () => {
  const all = [lunch, salary, deposit, withdrawal];
  const ids = (type: ChartType) =>
    all.filter((i) => matchesType(i, type)).map((i) => i.id);

  assert.deepEqual(ids("savings"), ["deposit", "withdrawal"]);
  assert.deepEqual(ids("expense"), ["lunch"]);
  assert.deepEqual(ids("income"), ["salary"]);
});

test("výběr cílů ukáže jen pohyby vybraných cílů, se štítkem přes „a zároveň“", () => {
  const filters = { ...EMPTY_FILTERS, goalIds: ["holiday"] };

  assert.equal(matchesFilters(holidayDeposit, filters), true);
  assert.equal(matchesFilters(deposit, filters), false);

  const withTag = { ...filters, tagIds: ["work"] };

  assert.equal(matchesFilters(holidayDeposit, withTag), false);
  assert.equal(
    matchesFilters({ ...holidayDeposit, tagIds: ["work"] }, withTag),
    true,
  );
});

test("výběr cíle je aktivní filtr, prázdný filtr ne", () => {
  assert.equal(hasActiveFilters(EMPTY_FILTERS), false);
  assert.equal(
    hasActiveFilters({ ...EMPTY_FILTERS, goalIds: ["holiday"] }),
    true,
  );
});

test("součty podle cílů: vklady minus výběry, od největšího", () => {
  assert.deepEqual(
    totalsByGoal([deposit, withdrawal, holidayDeposit, lunch]).map((g) => [
      g.goalId,
      g.net,
    ]),
    [
      ["holiday", 400],
      ["goal-auto", 300],
    ],
  );
});

test("filtr podle člena: jen záznamy vybraných autorů, bez autora ne", () => {
  const author = (userId: string) => ({
    userId,
    name: userId,
    email: `${userId}@example.test`,
    avatarColors: null,
  });

  const byOlga = item("olga-1", { author: author("olga") });
  const byMarek = item("marek-1", { author: author("marek") });
  const orphan = item("orphan", { author: null });

  const filters = {
    categoryIds: [],
    tagIds: [],
    goalIds: [],
    authorIds: ["olga"],
  };

  assert.deepEqual(
    [byOlga, byMarek, orphan]
      .filter((i) => matchesFilters(i, filters))
      .map((i) => i.id),
    ["olga-1"],
  );

  assert.equal(
    matchesFilters(byMarek, { ...filters, authorIds: ["olga", "marek"] }),
    true,
  );
});

test("štítek, se kterým vybraná kategorie nemá transakce, ji odznačí", () => {
  const filters = {
    ...EMPTY_FILTERS,
    categoryIds: ["food", "transport"],
    tagIds: ["holiday"],
  };

  // Jídlo (lunch) štítek „holiday“ nemá, Doprava (ticket) ano.
  assert.deepEqual(
    pruneHiddenSelection([lunch, ticket, hotel], filters).categoryIds,
    ["transport"],
  );
});

test("člen bez pohybů ve vybraném cíli ho odznačí", () => {
  const filters = {
    ...EMPTY_FILTERS,
    goalIds: ["goal-auto", "holiday"],
    authorIds: ["olga"],
  };

  const olgaDeposit: TransactionItem = {
    ...holidayDeposit,
    author: {
      userId: "olga",
      name: "Olga",
      email: "olga@example.test",
      avatarColors: null,
    },
  };

  assert.deepEqual(
    pruneHiddenSelection([deposit, olgaDeposit], filters).goalIds,
    ["holiday"],
  );
});
