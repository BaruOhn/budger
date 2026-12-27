import assert from "node:assert/strict";
import test from "node:test";

import { firstParam } from "./search-params";

test("hodnota parametru, u opakovaného první, chybějící je null", () => {
  assert.equal(firstParam("2026-12"), "2026-12");
  assert.equal(firstParam(["2026-12", "2026-11"]), "2026-12");
  assert.equal(firstParam(undefined), null);
  assert.equal(firstParam([]), null);
});
