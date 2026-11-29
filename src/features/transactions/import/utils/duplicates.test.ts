import assert from "node:assert/strict";

import test from "node:test";

import { findPossibleDuplicateRowIds } from "./duplicates";

const coffee = { date: "2026-11-10", amount: 89, type: "expense" as const };

test("řádek se stejným datem, typem a částkou je možná duplicita", () => {
  const duplicates = findPossibleDuplicateRowIds(
    [
      { id: "row-1", ...coffee },
      { id: "row-2", ...coffee, amount: 90 },
      { id: "row-3", ...coffee, date: "2026-11-11" },
      { id: "row-4", ...coffee, type: "income" },
    ],
    [coffee],
  );

  assert.deepEqual([...duplicates], ["row-1"]);
});

test("počítá se s počtem výskytů", () => {
  // Dvě stejné kávy ve výpisu, v peněžence jen jedna.
  const duplicates = findPossibleDuplicateRowIds(
    [
      { id: "row-1", ...coffee },
      { id: "row-2", ...coffee },
    ],
    [coffee],
  );

  assert.deepEqual([...duplicates], ["row-1"]);

  // Obě kávy už v peněžence jsou.
  assert.deepEqual(
    [
      ...findPossibleDuplicateRowIds(
        [
          { id: "row-1", ...coffee },
          { id: "row-2", ...coffee },
        ],
        [coffee, coffee],
      ),
    ],
    ["row-1", "row-2"],
  );
});

test("částky se porovnávají na haléře", () => {
  const duplicates = findPossibleDuplicateRowIds(
    [{ id: "row-1", ...coffee, amount: 0.1 + 0.2 }],
    [{ ...coffee, amount: 0.3 }],
  );

  assert.deepEqual([...duplicates], ["row-1"]);
});

test("bez existujících transakcí není nic duplicitní", () => {
  assert.equal(
    findPossibleDuplicateRowIds([{ id: "row-1", ...coffee }], []).size,
    0,
  );
});

test("vklad a výběr se porovnávají podle směru peněz", () => {
  const savingsTransfer = { date: "2026-11-05", amount: 2000 };

  const duplicates = findPossibleDuplicateRowIds(
    [
      // Odchozí platba ve výpisu = existující vklad do spoření.
      { id: "row-1", ...savingsTransfer, type: "expense" },
      // Příchozí platba = existující výběr ze spoření.
      { id: "row-2", ...savingsTransfer, type: "income" },
      // Druhá odchozí platba už protějšek nemá.
      { id: "row-3", ...savingsTransfer, type: "expense" },
    ],
    [
      { ...savingsTransfer, type: "deposit" },
      { ...savingsTransfer, type: "withdrawal" },
    ],
  );

  assert.deepEqual([...duplicates], ["row-1", "row-2"]);
});
