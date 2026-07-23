import assert from "node:assert/strict";
import test from "node:test";

import {
  dateOnlyToUtcDate,
  utcDateToDateOnly,
} from "@/lib/dateOnly";

import {
  getDueOccurrenceSchedule,
  getNextOccurrenceDateOnly,
} from "./recurrence";

function toDateOnlyList(
  dates: Date[],
): string[] {
  return dates.map(
    utcDateToDateOnly,
  );
}

test(
  "denní plán pokračuje následujícím dnem",
  () => {
    assert.equal(
      getNextOccurrenceDateOnly({
        anchorDate:
          "2026-01-31",

        currentDate:
          "2026-01-31",

        frequency:
          "daily",
      }),

      "2026-02-01",
    );
  },
);

test(
  "týdenní plán pokračuje přes hranici měsíce",
  () => {
    assert.equal(
      getNextOccurrenceDateOnly({
        anchorDate:
          "2026-02-25",

        currentDate:
          "2026-02-25",

        frequency:
          "weekly",
      }),

      "2026-03-04",
    );
  },
);

test(
  "měsíční plán zachová kotvu 31. dne",
  () => {
    const february =
      getNextOccurrenceDateOnly({
        anchorDate:
          "2026-01-31",

        currentDate:
          "2026-01-31",

        frequency:
          "monthly",
      });

    assert.equal(
      february,
      "2026-02-28",
    );

    const march =
      getNextOccurrenceDateOnly({
        anchorDate:
          "2026-01-31",

        currentDate:
          february,

        frequency:
          "monthly",
      });

    assert.equal(
      march,
      "2026-03-31",
    );
  },
);

test(
  "měsíční plán střídá poslední platný den měsíce",
  () => {
    const september =
      getNextOccurrenceDateOnly({
        anchorDate:
          "2026-08-31",

        currentDate:
          "2026-08-31",

        frequency:
          "monthly",
      });

    assert.equal(
      september,
      "2026-09-30",
    );

    assert.equal(
      getNextOccurrenceDateOnly({
        anchorDate:
          "2026-08-31",

        currentDate:
          september,

        frequency:
          "monthly",
      }),

      "2026-10-31",
    );
  },
);

test(
  "roční plán zachová kotvu přestupného dne",
  () => {
    const year2025 =
      getNextOccurrenceDateOnly({
        anchorDate:
          "2024-02-29",

        currentDate:
          "2024-02-29",

        frequency:
          "yearly",
      });

    assert.equal(
      year2025,
      "2025-02-28",
    );

    const year2026 =
      getNextOccurrenceDateOnly({
        anchorDate:
          "2024-02-29",

        currentDate:
          year2025,

        frequency:
          "yearly",
      });

    assert.equal(
      year2026,
      "2026-02-28",
    );

    const year2027 =
      getNextOccurrenceDateOnly({
        anchorDate:
          "2024-02-29",

        currentDate:
          year2026,

        frequency:
          "yearly",
      });

    const year2028 =
      getNextOccurrenceDateOnly({
        anchorDate:
          "2024-02-29",

        currentDate:
          year2027,

        frequency:
          "yearly",
      });

    assert.equal(
      year2028,
      "2028-02-29",
    );
  },
);

test(
  "catch-up vrátí všechny zmeškané měsíční výskyty",
  () => {
    const result =
      getDueOccurrenceSchedule({
        anchorDate:
          dateOnlyToUtcDate(
            "2026-01-31",
          ),

        nextDate:
          dateOnlyToUtcDate(
            "2026-01-31",
          ),

        frequency:
          "monthly",

        throughDate:
          dateOnlyToUtcDate(
            "2026-04-30",
          ),
      });

    assert.deepEqual(
      toDateOnlyList(
        result.dueDates,
      ),

      [
        "2026-01-31",
        "2026-02-28",
        "2026-03-31",
        "2026-04-30",
      ],
    );

    assert.equal(
      utcDateToDateOnly(
        result.nextDate,
      ),
      "2026-05-31",
    );

    assert.equal(
      result.hasEnded,
      false,
    );
  },
);

test(
  "datum ukončení je zahrnuto",
  () => {
    const result =
      getDueOccurrenceSchedule({
        anchorDate:
          dateOnlyToUtcDate(
            "2026-01-01",
          ),

        nextDate:
          dateOnlyToUtcDate(
            "2026-01-01",
          ),

        frequency:
          "daily",

        throughDate:
          dateOnlyToUtcDate(
            "2026-01-10",
          ),

        endsAt:
          dateOnlyToUtcDate(
            "2026-01-03",
          ),
      });

    assert.deepEqual(
      toDateOnlyList(
        result.dueDates,
      ),

      [
        "2026-01-01",
        "2026-01-02",
        "2026-01-03",
      ],
    );

    assert.equal(
      utcDateToDateOnly(
        result.nextDate,
      ),
      "2026-01-04",
    );

    assert.equal(
      result.hasEnded,
      true,
    );
  },
);

test(
  "budoucí plán nemá žádný splatný výskyt",
  () => {
    const result =
      getDueOccurrenceSchedule({
        anchorDate:
          dateOnlyToUtcDate(
            "2026-08-10",
          ),

        nextDate:
          dateOnlyToUtcDate(
            "2026-08-10",
          ),

        frequency:
          "monthly",

        throughDate:
          dateOnlyToUtcDate(
            "2026-07-31",
          ),
      });

    assert.deepEqual(
      result.dueDates,
      [],
    );

    assert.equal(
      utcDateToDateOnly(
        result.nextDate,
      ),
      "2026-08-10",
    );
  },
);

test(
  "výskyt před kotvou je odmítnut",
  () => {
    assert.throws(
      () =>
        getDueOccurrenceSchedule({
          anchorDate:
            dateOnlyToUtcDate(
              "2026-05-10",
            ),

          nextDate:
            dateOnlyToUtcDate(
              "2026-05-01",
            ),

          frequency:
            "monthly",

          throughDate:
            dateOnlyToUtcDate(
              "2026-06-30",
            ),
        }),

      /Příští výskyt nemůže být před počátečním datem/,
    );
  },
);