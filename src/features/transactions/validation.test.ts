import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "@/lib/action-result";

import { NOTE_MAX_LENGTH } from "./constants";
import { parseTransactionInput } from "./validation";

const VALID = {
  amount: 1250.5,
  type: "expense",
  categoryId: "cat-1",
  date: "2026-12-05",
};

test("platný vstup se vrátí s datem, oříznutou poznámkou a bez duplicit", () => {
  const parsed = parseTransactionInput({
    ...VALID,
    note: "  oběd  ",
    tagIds: ["t1", "t1", "t2"],
  });

  assert.equal(parsed.date.toISOString(), "2026-12-05T00:00:00.000Z");
  assert.equal(parsed.note, "oběd");
  assert.deepEqual(parsed.tagIds, ["t1", "t2"]);
  assert.deepEqual(parsed.excludedBudgetIds, []);
});

test("prázdná poznámka se uloží jako žádná", () => {
  assert.equal(parseTransactionInput({ ...VALID, note: "   " }).note, null);
});

test("poznámka smí mít nejvýše povolenou délku", () => {
  const longest = "a".repeat(NOTE_MAX_LENGTH);

  assert.equal(
    parseTransactionInput({ ...VALID, note: longest }).note,
    longest,
  );
  assert.throws(
    () => parseTransactionInput({ ...VALID, note: `${longest}a` }),
    ActionError,
  );
});

test("neplatné hodnoty se odmítnou srozumitelnou chybou", () => {
  for (const override of [
    { amount: 0 },
    { amount: "100" },
    { type: "deposit" },
    { categoryId: "" },
    { categoryId: 5 },
    { date: "2026-02-30" },
    { date: "5. 12. 2026" },
    { date: "1999-12-31" },
    { date: "2099-01-01" },
    { note: 42 },
    { tagIds: "t1" },
    { tagIds: [1] },
    { excludedBudgetIds: [""] },
  ]) {
    assert.throws(
      () => parseTransactionInput({ ...VALID, ...override }),
      ActionError,
      JSON.stringify(override),
    );
  }

  assert.throws(() => parseTransactionInput(undefined), ActionError);
});
