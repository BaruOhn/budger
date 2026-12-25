import assert from "node:assert/strict";
import test from "node:test";

import { buildBudgetCarryOver, canCarryOverBudget } from "./budget-carry-over";

const household = {
  id: "b-household",
  name: "Domácnost",
  totalAmount: 20000,
  pinned: true,
  limits: [
    {
      categoryId: "c-housing",
      categoryName: "Bydlení",
      amount: 15000,
      archived: false,
    },
    {
      categoryId: "c-old",
      categoryName: "Staré",
      amount: 1000,
      archived: true,
    },
  ],
};

const holiday = {
  id: "b-holiday",
  name: "Dovolená",
  totalAmount: 8000,
  pinned: false,
  limits: [],
};

test("archivovaná kategorie se nepřevede, ale zůstane v seznamu vynechaných", () => {
  assert.deepEqual(buildBudgetCarryOver([household], []), [
    {
      id: "b-household",
      name: "Domácnost",
      totalAmount: 20000,
      pinned: true,
      hadCategories: true,
      categoryLimits: { "c-housing": 15000 },
      skippedCategoryNames: ["Staré"],
    },
  ]);
});

test("rozpočet se stejným názvem ve vybraném měsíci se nenabízí", () => {
  const items = buildBudgetCarryOver([household, holiday], ["  domácnost "]);

  assert.deepEqual(
    items.map((item) => item.name),
    ["Dovolená"],
  );
});

test("rozpočet bez kategorií zůstane bez kategorií", () => {
  const [item] = buildBudgetCarryOver([holiday], ["Domácnost"]);
  assert.equal(item.hadCategories, false);
  assert.deepEqual(item.categoryLimits, {});
  assert.deepEqual(item.skippedCategoryNames, []);
  assert.equal(canCarryOverBudget(item), true);
});

test("rozpočet jen s archivovanými kategoriemi si pamatuje, že kategorie měl", () => {
  const [item] = buildBudgetCarryOver(
    [{ ...household, limits: [household.limits[1]] }],
    [],
  );

  assert.equal(item.hadCategories, true);
  assert.deepEqual(item.categoryLimits, {});
  assert.deepEqual(item.skippedCategoryNames, ["Staré"]);
  assert.equal(canCarryOverBudget(item), false);
});

test("vynechané kategorie jsou seřazené podle české abecedy", () => {
  const [item] = buildBudgetCarryOver(
    [
      {
        ...household,
        limits: ["Drogerie", "Dárky", "Chovatelství", "Hobby"].map(
          (categoryName, index) => ({
            categoryId: `c-${index}`,
            categoryName,
            amount: 100,
            archived: true,
          }),
        ),
      },
    ],
    [],
  );

  assert.deepEqual(item.skippedCategoryNames, [
    "Dárky",
    "Drogerie",
    "Hobby",
    "Chovatelství",
  ]);
});
