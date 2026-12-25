import assert from "node:assert/strict";
import test from "node:test";

import {
  clearFormErrors,
  getMinimumEndDate,
  isScheduleChanged,
  validateRecurringSchedule,
  type SavedRecurringSchedule,
} from "./recurring-schedule-form";

const TODAY = "2026-12-20";

const saved: SavedRecurringSchedule = {
  frequency: "monthly",
  anchorDate: "2026-10-31",
  nextDate: "2026-12-31",
};

const unchanged = {
  frequency: "monthly" as const,
  nextDate: "2026-12-31",
  endsAt: "",
};

test("harmonogram se mění jen opakováním nebo dalším termínem", () => {
  assert.equal(isScheduleChanged(null, unchanged), false);
  assert.equal(isScheduleChanged(saved, unchanged), false);
  assert.equal(
    isScheduleChanged(saved, { ...unchanged, endsAt: "2027-06-30" }),
    false,
  );
  assert.equal(
    isScheduleChanged(saved, { ...unchanged, frequency: "weekly" }),
    true,
  );
  assert.equal(
    isScheduleChanged(saved, { ...unchanged, nextDate: "2027-01-15" }),
    true,
  );
});

test("ukončení nejdřív v den kotvy, po změně harmonogramu v den termínu", () => {
  assert.equal(getMinimumEndDate(saved, unchanged), "2026-10-31");
  assert.equal(
    getMinimumEndDate(saved, { ...unchanged, nextDate: "2027-01-15" }),
    "2027-01-15",
  );
  assert.equal(getMinimumEndDate(null, unchanged), "2026-12-31");
  assert.equal(
    getMinimumEndDate(null, { ...unchanged, nextDate: "" }),
    undefined,
  );
});

test("platný harmonogram vrátí hodnoty k odeslání", () => {
  assert.deepEqual(
    validateRecurringSchedule(
      null,
      { ...unchanged, endsAt: "2027-06-30" },
      { kind: "payment", today: TODAY },
    ),
    { ok: true, nextDate: "2026-12-31", endsAt: "2027-06-30" },
  );
});

test("nový plán nesmí začít v minulosti", () => {
  assert.deepEqual(
    validateRecurringSchedule(
      null,
      { ...unchanged, nextDate: "2026-12-01" },
      { kind: "deposit", today: TODAY },
    ),
    { ok: false, errors: { nextDate: "První vklad nemůže být v minulosti." } },
  );
});

test("uložený plán s minulým termínem projde, dokud harmonogram nezmění", () => {
  const past = { ...saved, nextDate: "2026-12-01" };

  assert.equal(
    validateRecurringSchedule(
      past,
      { ...unchanged, nextDate: "2026-12-01" },
      { kind: "payment", today: TODAY },
    ).ok,
    true,
  );
  assert.deepEqual(
    validateRecurringSchedule(
      past,
      { ...unchanged, frequency: "weekly", nextDate: "2026-12-01" },
      { kind: "payment", today: TODAY },
    ),
    { ok: false, errors: { nextDate: "Další platba nemůže být v minulosti." } },
  );
});

test("ukončení před prvním nebo dalším výskytem je chyba", () => {
  assert.deepEqual(
    validateRecurringSchedule(
      saved,
      { ...unchanged, endsAt: "2026-10-30" },
      { kind: "deposit", today: TODAY },
    ),
    {
      ok: false,
      errors: { endsAt: "Datum ukončení nesmí být před prvním vkladem." },
    },
  );
  assert.deepEqual(
    validateRecurringSchedule(
      saved,
      { ...unchanged, nextDate: "2027-01-15", endsAt: "2027-01-10" },
      { kind: "payment", today: TODAY },
    ),
    {
      ok: false,
      errors: { endsAt: "Datum ukončení nesmí být před další platbou." },
    },
  );
});

test("vybraná pole přijdou o chybu i s chybou formuláře", () => {
  const errors = {
    amount: "Chyba částky",
    endsAt: "Chyba data",
    form: "Chyba",
  };

  assert.deepEqual(clearFormErrors(errors, ["endsAt"]), {
    amount: "Chyba částky",
    endsAt: undefined,
    form: undefined,
  });
});

test("bez chyb k smazání zůstane stejný objekt", () => {
  const errors: { amount?: string; endsAt?: string; form?: string } = {
    amount: "Chyba částky",
  };

  assert.equal(clearFormErrors(errors, ["endsAt"]), errors);
});

test("neplatná data mají vlastní hlášky", () => {
  assert.deepEqual(
    validateRecurringSchedule(
      null,
      { ...unchanged, nextDate: "2026-02-30", endsAt: "abc" },
      { kind: "payment", today: TODAY },
    ),
    {
      ok: false,
      errors: {
        nextDate: "Vyber platné datum první platby.",
        endsAt: "Vyber platné datum ukončení.",
      },
    },
  );
});
