import assert from "node:assert/strict";

import test from "node:test";

import { formatMonthTitle } from "./month-picker";

test("měsíc aktuálního roku bez roku, malým písmenem", () => {
  assert.equal(formatMonthTitle("2026-12", "2026-12"), "prosinec");
  assert.equal(formatMonthTitle("2026-01", "2026-12"), "leden");
});

test("měsíc jiného roku i s rokem", () => {
  assert.equal(formatMonthTitle("2025-12", "2026-03"), "prosinec 2025");
});
