import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "./action-result";
import {
  getTransactionDateBounds,
  isTransactionDateInRange,
  parseTransactionDate,
  TRANSACTION_DATE_RANGE_MESSAGE,
} from "./transaction-date";

const NOW = new Date("2026-02-15T12:00Z");

test("datum transakce jde od začátku historie do konce aktuálního měsíce", () => {
  assert.deepEqual(getTransactionDateBounds(NOW), {
    min: "2000-01-01",
    max: "2026-02-28",
  });
});

test("konec měsíce se počítá v časovém pásmu aplikace", () => {
  // Půl hodiny před půlnocí UTC je v Praze už Nový rok.
  const newYearInPrague = new Date("2026-12-31T23:30Z");
  assert.equal(getTransactionDateBounds(newYearInPrague).max, "2027-01-31");
});

test("rozsah zahrnuje obě krajní data", () => {
  assert.equal(isTransactionDateInRange("2000-01-01", NOW), true);
  assert.equal(isTransactionDateInRange("2026-02-28", NOW), true);
  assert.equal(isTransactionDateInRange("1999-12-31", NOW), false);
  assert.equal(isTransactionDateInRange("2026-03-01", NOW), false);
});

test("platné datum převede na půlnoc UTC", () => {
  assert.deepEqual(
    parseTransactionDate("2026-02-10", "Neplatné datum.", NOW),
    new Date("2026-02-10T00:00:00Z"),
  );
});

test("neplatné datum odmítne s předanou hláškou", () => {
  for (const value of ["2026-02-30", "10. 2. 2026", 20260210, null]) {
    assert.throws(
      () => parseTransactionDate(value, "Neplatné datum.", NOW),
      new ActionError("Neplatné datum."),
    );
  }
});

test("datum mimo rozsah odmítne s hláškou o rozsahu", () => {
  for (const value of ["1999-12-31", "2035-06-01"]) {
    assert.throws(
      () => parseTransactionDate(value, "Neplatné datum.", NOW),
      new ActionError(TRANSACTION_DATE_RANGE_MESSAGE),
    );
  }
});
