import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "./action-result";
import {
  dateOnlyToUtcDate,
  dateToDateOnlyInTimeZone,
  isDateOnlyString,
  parseDateOnlyInput,
  todayDateOnly,
  utcDateToDateOnly,
} from "./date-only";

test("platné datum musí mít tvar YYYY-MM-DD a existovat v kalendáři", () => {
  assert.equal(isDateOnlyString("2028-02-29"), true);
  assert.equal(isDateOnlyString("2026-02-29"), false);
  assert.equal(isDateOnlyString("2026-2-1"), false);
  assert.equal(isDateOnlyString("1. 2. 2026"), false);
});

test("datum se ukládá jako půlnoc UTC a zpět se převede beze změny", () => {
  const date = dateOnlyToUtcDate("2026-12-31");

  assert.equal(date.toISOString(), "2026-12-31T00:00:00.000Z");
  assert.equal(utcDateToDateOnly(date), "2026-12-31");
});

test("okamžik připadne na den podle časového pásma", () => {
  // Půl hodiny před půlnocí UTC je v Praze už Nový rok.
  const newYearInPrague = new Date("2026-12-31T23:30Z");

  assert.equal(dateToDateOnlyInTimeZone(newYearInPrague, "UTC"), "2026-12-31");
  assert.equal(
    dateToDateOnlyInTimeZone(newYearInPrague, "Europe/Prague"),
    "2027-01-01",
  );
});

test("dnešek se počítá v časovém pásmu aplikace", () => {
  assert.equal(todayDateOnly(new Date("2026-12-31T23:30Z")), "2027-01-01");
  assert.equal(todayDateOnly(new Date("2026-07-01T21:59Z")), "2026-07-01");
  assert.equal(todayDateOnly(new Date("2026-07-01T22:00Z")), "2026-07-02");
});

test("datum z formuláře převede, neplatné odmítne s předanou hláškou", () => {
  assert.deepEqual(
    parseDateOnlyInput("2027-01-15", "Chyba."),
    new Date("2027-01-15T00:00:00Z"),
  );

  for (const value of ["2027-02-30", "15. 1. 2027", 20270115, null]) {
    assert.throws(
      () => parseDateOnlyInput(value, "Chyba."),
      new ActionError("Chyba."),
    );
  }
});
