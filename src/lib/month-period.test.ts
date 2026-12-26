import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ActionError } from "./action-result";
import {
  getCurrentMonthKey,
  getTrailingMonthKeys,
  monthKeyToUtcStart,
  requireHistoryPeriod,
  resolveHistoryPeriod,
  shiftMonthKey,
} from "./month-period";

// 10. prosince 2026 v poledne (Praha) – aktuální měsíc 2026-12.
const NOW = new Date("2026-12-10T11:00:00Z");

describe("resolveHistoryPeriod", () => {
  it("bez parametru aktuální měsíc, v nabídce posledních 12 měsíců", () => {
    const period = resolveHistoryPeriod(undefined, NOW);

    assert.equal(period.key, "2026-12");
    assert.equal(period.isRecent, true);
    assert.equal(period.availableMonths.length, 12);
    assert.equal(period.availableMonths.at(-1)?.value, "2026-01");
    assert.equal(period.newerMonthKey, null);
  });

  it("starší měsíc se otevře a přidá se na konec nabídky", () => {
    const period = resolveHistoryPeriod("2025-05", NOW);

    assert.equal(period.key, "2025-05");
    assert.equal(period.isRecent, false);
    assert.equal(period.availableMonths.length, 13);
    assert.deepEqual(period.availableMonths.at(-1), {
      value: "2025-05",
      label: "Květen 2025",
    });
    assert.equal(period.olderMonthKey, "2025-04");
    assert.equal(period.newerMonthKey, "2025-06");
  });

  it("budoucí, příliš starý nebo neplatný měsíc vede na aktuální", () => {
    for (const value of ["2027-01", "1999-12", "2025-13", "abc"]) {
      assert.equal(resolveHistoryPeriod(value, NOW).key, "2026-12", value);
    }
  });

  it("nejstarší povolený měsíc je leden 2000", () => {
    const period = resolveHistoryPeriod("2000-01", NOW);

    assert.equal(period.key, "2000-01");
    assert.equal(period.olderMonthKey, null);
  });
});

describe("requireHistoryPeriod", () => {
  it("zápis do staršího měsíce projde (vklad se starším datem)", () => {
    assert.equal(requireHistoryPeriod("2024-03", {}, NOW).key, "2024-03");
  });

  it("recentOnly povolí jen posledních 12 měsíců (nový rozpočet)", () => {
    assert.equal(
      requireHistoryPeriod("2026-01", { recentOnly: true }, NOW).key,
      "2026-01",
    );
    assert.throws(
      () => requireHistoryPeriod("2025-12", { recentOnly: true }, NOW),
      ActionError,
    );
  });

  it("budoucí nebo neplatný měsíc je chyba", () => {
    for (const value of ["2027-01", "1999-12", "2026-1", 202601, null]) {
      assert.throws(() => requireHistoryPeriod(value, {}, NOW), ActionError);
    }
  });
});

describe("getCurrentMonthKey", () => {
  it("aktuální měsíc v Praze, ne v UTC", () => {
    assert.equal(getCurrentMonthKey(NOW), "2026-12");
    // 31. 12. ve 23:30 UTC je v Praze už leden.
    assert.equal(
      getCurrentMonthKey(new Date("2026-12-31T23:30:00Z")),
      "2027-01",
    );
  });
});

describe("posun měsíců", () => {
  it("posun přes přelom roku", () => {
    assert.equal(shiftMonthKey("2026-12", 1), "2027-01");
    assert.equal(shiftMonthKey("2026-01", -1), "2025-12");
  });

  it("posledních 6 měsíců končí zadaným měsícem i přes přelom roku", () => {
    assert.deepEqual(getTrailingMonthKeys("2026-02", 6), [
      "2025-09",
      "2025-10",
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
    assert.equal(getTrailingMonthKeys("2026-11", 12)[0], "2025-12");
  });

  it("začátek měsíce je půlnoc UTC", () => {
    assert.equal(
      monthKeyToUtcStart("2025-12").toISOString(),
      "2025-12-01T00:00:00.000Z",
    );
  });
});
