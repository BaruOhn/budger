import assert from "node:assert/strict";

import test from "node:test";

import { assertCategoriesUsable } from "./usable-categories";

const food = { id: "food", type: "expense", archivedAt: null };

const salary = { id: "salary", type: "income", archivedAt: null };

const archived = { id: "old", type: "expense", archivedAt: new Date() };

test("platné kategorie projdou, i různých typů najednou (import)", () => {
  assert.doesNotThrow(() =>
    assertCategoriesUsable(
      [
        { categoryId: "food", type: "expense" },
        { categoryId: "salary", type: "income" },
        { categoryId: "food", type: "expense" },
      ],
      [food, salary],
    ),
  );
});

test("chybějící kategorie (jiná peněženka) se odmítne", () => {
  assert.throws(
    () =>
      assertCategoriesUsable([{ categoryId: "cizí", type: "expense" }], [food]),
    /neexistuje nebo nepatří/,
  );
});

test("kategorie jiného typu se odmítne", () => {
  assert.throws(
    () =>
      assertCategoriesUsable(
        [{ categoryId: "salary", type: "expense" }],
        [salary],
      ),
    /neodpovídá typu/,
  );
});

test("archivovanou kategorii lze jen ponechat, ne nově použít", () => {
  const uses = [{ categoryId: "old", type: "expense" as const }];

  assert.throws(
    () => assertCategoriesUsable(uses, [archived]),
    /Archivovanou kategorii/,
  );

  assert.doesNotThrow(() =>
    assertCategoriesUsable(uses, [archived], {
      allowArchived: new Set(["old"]),
    }),
  );
});
