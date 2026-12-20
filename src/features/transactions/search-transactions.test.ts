import assert from "node:assert/strict";

import test from "node:test";

import {
  matchesSearch,
  matchesSearchText,
  searchTransactionGroups,
} from "./search-transactions";

import type { CategorizedTransactionItem, TransactionItem } from "./types";

function item(
  overrides: Partial<CategorizedTransactionItem> = {},
): CategorizedTransactionItem {
  return {
    id: "t1",
    title: "Oběd s kolegy",
    amount: -1250.5,
    rawAmount: 1250.5,
    type: "expense",
    category: "Jídlo",
    categoryId: "food",
    categoryColor: "#000000",
    icon: "other" as TransactionItem["icon"],
    note: "Oběd s kolegy",
    date: "2026-11-01",
    tagIds: [],
    excludedBudgetIds: [],
    tags: [],
    savingsGoalName: null,
    author: null,
    ...overrides,
  };
}

test("hledá v názvu a kategorii bez ohledu na velikost písmen a diakritiku", () => {
  assert.equal(matchesSearch(item(), "OBED"), true);
  assert.equal(matchesSearch(item(), "jidlo"), true);
  assert.equal(matchesSearch(item(), "doprava"), false);
});

test("víc slov musí sedět všechna", () => {
  assert.equal(matchesSearch(item(), "oběd kolegy"), true);
  assert.equal(matchesSearch(item(), "oběd rodina"), false);
});

test("najde částku i s mezerou nebo haléři", () => {
  assert.equal(matchesSearch(item(), "1250"), true);
  assert.equal(matchesSearch(item(), "1 250"), true);
  assert.equal(matchesSearch(item(), "1250,50"), true);
  assert.equal(matchesSearch(item(), "999"), false);
});

test("u vkladu hledá i název cíle", () => {
  const deposit: TransactionItem = {
    ...item({ title: "Vklad", category: "Vklad do spoření", note: "" }),
    type: "deposit",
    categoryId: null,
    savingsGoalName: "Dovolená",
    savingsGoalDeleted: false,
    savingsGoalId: "holiday",
    savingsGoalColor: "#000000",
  };

  assert.equal(matchesSearch(deposit, "dovolena"), true);
});

test("prázdné hledání nic neskryje, prázdné dny zmizí", () => {
  const groups = [
    { id: "d1", dateLabel: "1. 11.", items: [item()] },
    {
      id: "d2",
      dateLabel: "2. 11.",
      items: [
        item({ id: "t2", title: "Nájem", note: "", category: "Bydlení" }),
      ],
    },
  ];

  assert.equal(searchTransactionGroups(groups, "  ").length, 2);
  assert.deepEqual(
    searchTransactionGroups(groups, "najem").map((group) => group.id),
    ["d2"],
  );
});

test("matchesSearchText najde text s rozloženou diakritikou (export z banky)", () => {
  // „Spořící“ zapsané jako písmena + samostatné háčky a čárky (NFD).
  const bankText = "Převod na Spořící účet".normalize("NFD");

  assert.equal(matchesSearchText(bankText, "Spořící"), true);
  assert.equal(matchesSearchText(bankText, "sporici"), true);
  assert.equal(matchesSearchText(bankText, "SPOŘÍCÍ účet"), true);
  assert.equal(matchesSearchText(bankText, "běžný"), false);
});

test("matchesSearchText s prázdným dotazem odpovídá všemu", () => {
  assert.equal(matchesSearchText("cokoli", "   "), true);
});
