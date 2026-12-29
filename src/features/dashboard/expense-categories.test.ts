import assert from "node:assert/strict";

import test from "node:test";

import {
  buildExpenseCategoryShares,
  type ExpenseCategoryInfo,
} from "./expense-categories";

const category = (id: string): ExpenseCategoryInfo => ({
  id,
  name: id.toUpperCase(),
  color: "#6965A8",
  icon: "groceries",
});

test("největší kategorie jsou první, zbytek je souhrn Ostatní", () => {
  const shares = buildExpenseCategoryShares(
    [
      { categoryId: "c", amount: 100 },
      { categoryId: "a", amount: 500 },
      { categoryId: "b", amount: 300 },
      { categoryId: "d", amount: 100 },
    ],
    ["a", "b", "c", "d"].map(category),
    2,
  );

  assert.deepEqual(
    shares.map((share) => [share.category?.id ?? null, share.amount]),
    [
      ["a", 500],
      ["b", 300],
      [null, 200],
    ],
  );

  assert.deepEqual(
    shares.map((share) => share.percent),
    [50, 30, 20],
  );
});

test("bez výdajů se nevrátí nic, souhrn se přidá jen když něco zbyde", () => {
  assert.deepEqual(buildExpenseCategoryShares([], []), []);

  assert.equal(
    buildExpenseCategoryShares(
      [{ categoryId: "a", amount: 10 }],
      [category("a")],
    ).length,
    1,
  );
});
