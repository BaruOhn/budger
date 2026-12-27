import assert from "node:assert/strict";
import test from "node:test";

import {
  formatMonthName,
  formatMonthTitle,
  formatMonthYear,
} from "./month-format";

test("název měsíce podle zadaného tvaru, zkratka bez tečky", () => {
  assert.equal(formatMonthName("2026-11", { month: "short" }), "lis");
  assert.equal(formatMonthName("2026-11", { month: "long" }), "listopad");
});

test("měsíc s rokem", () => {
  assert.equal(formatMonthYear("2026-11"), "listopad 2026");
});

test("měsíc aktuálního roku bez roku, malým písmenem", () => {
  assert.equal(formatMonthTitle("2026-12", "2026-12"), "prosinec");
  assert.equal(formatMonthTitle("2026-01", "2026-12"), "leden");
});

test("měsíc jiného roku i s rokem", () => {
  assert.equal(formatMonthTitle("2025-12", "2026-03"), "prosinec 2025");
});
