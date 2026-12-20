import assert from "node:assert/strict";

import test from "node:test";

import { buildCategoryTrend, parseCategoryTrendInput } from "./category-trend";

const housing = { id: "c-housing", name: "Bydlení", color: "#769EDB" };
const energy = { id: "c-energy", name: "Energie", color: "#77BFA3" };

test("měsíc bez útraty má nulu, haléře se sčítají přesně", () => {
  const trend = buildCategoryTrend(
    ["2026-09", "2026-10", "2026-11"],
    [housing],
    [
      { month: "2026-10", categoryId: "c-housing", amount: 0.1 },
      { month: "2026-10", categoryId: "c-housing", amount: 0.2 },
      { month: "2026-11", categoryId: "c-housing", amount: 15000 },
    ],
  );

  assert.deepEqual(trend, {
    months: ["2026-09", "2026-10", "2026-11"],
    series: [{ ...housing, amounts: [0, 0.3, 15000] }],
  });
});

test("kategorie s největší útratou je první, i bez útraty v grafu zůstane", () => {
  const trend = buildCategoryTrend(
    ["2026-10", "2026-11"],
    [energy, housing, { id: "c-empty", name: "Bez útraty", color: "#000000" }],
    [
      { month: "2026-10", categoryId: "c-energy", amount: 2000 },
      { month: "2026-11", categoryId: "c-housing", amount: 15000 },
      // Řádek jiné kategorie se do řad nezapočítá.
      { month: "2026-11", categoryId: "c-other", amount: 99 },
    ],
  );

  assert.deepEqual(
    trend.series.map((series) => [series.name, series.amounts]),
    [
      ["Bydlení", [0, 15000]],
      ["Energie", [2000, 0]],
      ["Bez útraty", [0, 0]],
    ],
  );
});

test("platný vstup grafu, duplicitní ID se sloučí", () => {
  assert.deepEqual(
    parseCategoryTrendInput({
      type: "expense",
      categoryIds: ["c-1", "c-1", "c-2"],
      tagIds: [],
    }),
    { type: "expense", categoryIds: ["c-1", "c-2"], tagIds: [] },
  );
});

test("neplatný vstup grafu se odmítne", () => {
  const valid = { type: "income", categoryIds: ["c-1"], tagIds: ["t-1"] };

  for (const input of [
    null,
    "expense",
    { ...valid, type: "deposit" },
    { ...valid, categoryIds: [] },
    { ...valid, categoryIds: "c-1" },
    { ...valid, categoryIds: [1] },
    { ...valid, tagIds: [""] },
    { ...valid, tagIds: undefined },
    { ...valid, categoryIds: Array.from({ length: 101 }, (_, i) => `c-${i}`) },
  ]) {
    assert.equal(parseCategoryTrendInput(input), null);
  }
});
