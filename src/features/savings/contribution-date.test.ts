import assert from "node:assert/strict";
import test from "node:test";

import { getDefaultContributionDate } from "./contribution-date";

test("dnešek se počítá v časovém pásmu aplikace", () => {
  // Půl hodiny před půlnocí UTC je v Praze už Nový rok.
  const newYearInPrague = new Date("2026-12-31T23:30Z");
  assert.equal(getDefaultContributionDate(newYearInPrague), "2027-01-01");
});
