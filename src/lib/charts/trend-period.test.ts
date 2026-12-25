import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getTrailingMonthKeys } from "@/lib/month-period";

import { getEffectiveTrendMonthCount, getTrendEndMonth } from "./trend-period";

describe("getEffectiveTrendMonthCount", () => {
  const months = getTrailingMonthKeys("2026-11", 12).map((month) => ({
    month,
  }));

  it("vybraný měsíc v kratším období: zvolený počet", () => {
    assert.equal(getEffectiveTrendMonthCount(months, "2026-10", 6), 6);
  });

  it("starší vybraný měsíc mimo 6 měsíců: období 12", () => {
    assert.equal(getEffectiveTrendMonthCount(months, "2026-03", 6), 12);
    assert.equal(getEffectiveTrendMonthCount(months, "2026-03", 12), 12);
  });
});

describe("getTrendEndMonth", () => {
  it("posledních 12 měsíců: graf končí aktuálním měsícem", () => {
    assert.equal(getTrendEndMonth("2026-12", "2026-12"), "2026-12");
    assert.equal(getTrendEndMonth("2026-01", "2026-12"), "2026-12");
  });

  it("starší měsíc: graf končí jím", () => {
    assert.equal(getTrendEndMonth("2025-12", "2026-12"), "2025-12");
    assert.equal(getTrendEndMonth("2025-05", "2026-12"), "2025-05");
  });
});
