import assert from "node:assert/strict";
import test from "node:test";

import {
  getContributionDateBounds,
  getDefaultContributionDate,
} from "./contribution-date";

test("datum vkladu jde od začátku historie do konce aktuálního měsíce", () => {
  assert.deepEqual(getContributionDateBounds(new Date("2026-02-15T12:00Z")), {
    min: "2000-01-01",
    max: "2026-02-28",
  });
});

test("dnešek se počítá v časovém pásmu aplikace", () => {
  // Půl hodiny před půlnocí UTC je v Praze už Nový rok.
  const newYearInPrague = new Date("2026-12-31T23:30Z");
  assert.equal(getDefaultContributionDate(newYearInPrague), "2027-01-01");
  assert.equal(getContributionDateBounds(newYearInPrague).max, "2027-01-31");
});
