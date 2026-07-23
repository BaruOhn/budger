import assert from "node:assert/strict";

import test from "node:test";

import {
  utcDateToDateOnly,
} from "@/lib/dateOnly";

import {
  getImportedRecurringSchedule,
} from "./recurringSchedule";

test(
  "měsíční importovaný výskyt pokračuje až následující měsíc",
  () => {
    const schedule =
      getImportedRecurringSchedule(
        "2026-07-15",
        "monthly",
      );

    assert.equal(
      utcDateToDateOnly(
        schedule.anchorDate,
      ),
      "2026-07-15",
    );

    assert.equal(
      utcDateToDateOnly(
        schedule.nextDate,
      ),
      "2026-08-15",
    );
  },
);

test(
  "měsíční import zachová kotvu posledního dne",
  () => {
    const schedule =
      getImportedRecurringSchedule(
        "2026-01-31",
        "monthly",
      );

    assert.equal(
      utcDateToDateOnly(
        schedule.nextDate,
      ),
      "2026-02-28",
    );
  },
);

test(
  "týdenní import pokračuje za sedm dní",
  () => {
    const schedule =
      getImportedRecurringSchedule(
        "2026-07-20",
        "weekly",
      );

    assert.equal(
      utcDateToDateOnly(
        schedule.nextDate,
      ),
      "2026-07-27",
    );
  },
);