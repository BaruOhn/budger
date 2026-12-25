import assert from "node:assert/strict";
import test from "node:test";

import { monthlyEquivalent } from "./context-helpers";

test("pravidelná platba přepočtená na měsíc", () => {
  assert.equal(monthlyEquivalent(1200, "monthly"), 1200);
  assert.equal(monthlyEquivalent(1200, "yearly"), 100);
  assert.equal(monthlyEquivalent(100, "weekly"), 433.33);
  assert.equal(monthlyEquivalent(10, "daily"), 304.17);
});
