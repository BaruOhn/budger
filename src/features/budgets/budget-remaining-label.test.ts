import assert from "node:assert/strict";

import test from "node:test";

import { getBudgetRemainingLabel } from "./budget-remaining-label";

/*
 * Intl odděluje tisíce i měnu nedělitelnou mezerou; pro čitelnost testů
 * ji nahradíme obyčejnou.
 */
function label(spent: number, limit: number) {
  const result = getBudgetRemainingLabel(spent, limit);

  return { ...result, text: result.text.replace(/\s/g, " ") };
}

test("pod limitem ukáže zbývající částku", () => {
  assert.deepEqual(label(11_251, 15_000), {
    text: "zbývá 3 749 Kč",
    isOver: false,
  });
});

test("přesně na limitu ukáže „vyčerpáno“, ne překročení o 0 Kč", () => {
  assert.deepEqual(label(15_000, 15_000), { text: "vyčerpáno", isOver: false });

  // Součet 0,1 + 0,2 v desetinných číslech mírně přesahuje 0,3.
  assert.deepEqual(label(0.1 + 0.2, 0.3), { text: "vyčerpáno", isOver: false });
});

test("překročení o haléře se ukáže s haléři", () => {
  assert.deepEqual(label(15_000.3, 15_000), {
    text: "překročeno o 0,30 Kč",
    isOver: true,
  });
});

test("překročení o celé koruny se ukáže bez haléřů", () => {
  assert.deepEqual(label(16_250, 15_000), {
    text: "překročeno o 1 250 Kč",
    isOver: true,
  });
});

test("bez čerpání ukáže celý limit jako zbývající", () => {
  assert.deepEqual(label(0, 500), { text: "zbývá 500 Kč", isOver: false });
});
