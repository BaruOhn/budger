import assert from "node:assert/strict";

import test from "node:test";

import {
  filterTransactionGroups,
  matchesFilters,
  totalsByCategory,
} from "./filterTransactions";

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
  const filters = {
    categoryIds: [],
    tagIds: [],
    savings: false,
    authorIds: [],
  };

  assert.ok(
    [lunch, ticket, hotel, salary].every((i) => matchesFilters(i, filters)),
  );
});

test("více kategorií se kombinuje přes „nebo“", () => {
  const filters = {
    categoryIds: ["food", "transport"],
    tagIds: [],
    savings: false,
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
    savings: false,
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
    savings: false,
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
};

test("vklad do spoření nemá kategorii: filtr kategorie ho skryje", () => {
  assert.equal(
    matchesFilters(deposit, {
      categoryIds: [],
      tagIds: [],
      savings: false,
      authorIds: [],
    }),
    true,
  );
  assert.equal(
    matchesFilters(deposit, {
      categoryIds: ["food"],
      tagIds: [],
      savings: false,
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

test("filtr Spoření ukáže jen vklady a výběry", () => {
  const filters = { categoryIds: [], tagIds: [], savings: true, authorIds: [] };

  assert.equal(matchesFilters(deposit, filters), true);
  assert.equal(matchesFilters(lunch, filters), false);
});

test("Spoření a kategorie se kombinují přes „nebo“, se štítkem přes „a zároveň“", () => {
  const either = {
    categoryIds: ["food"],
    tagIds: [],
    savings: true,
    authorIds: [],
  };

  assert.equal(matchesFilters(deposit, either), true);
  assert.equal(matchesFilters(lunch, either), true);
  assert.equal(matchesFilters(ticket, either), false);

  const withTag = {
    categoryIds: [],
    tagIds: ["work"],
    savings: true,
    authorIds: [],
  };

  assert.equal(matchesFilters(deposit, withTag), false);
  assert.equal(matchesFilters({ ...deposit, tagIds: ["work"] }, withTag), true);
});

test("filtr podle člena: jen záznamy vybraných autorů, bez autora ne", () => {
  const author = (userId: string) => ({
    userId,
    name: userId,
    email: null,
    avatarColors: null,
  });

  const byOlga = item("olga-1", { author: author("olga") });
  const byMarek = item("marek-1", { author: author("marek") });
  const orphan = item("orphan", { author: null });

  const filters = {
    categoryIds: [],
    tagIds: [],
    savings: false,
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
