import assert from "node:assert/strict";
import test from "node:test";

import { formatMonthName } from "@/lib/month-format";
import { getCurrentMonthKey } from "@/lib/month-period";

import { formatBudgetTitle } from "./budget-title";

test("název rozpočtu aktuálního roku je bez roku", () => {
  const monthKey = getCurrentMonthKey();

  assert.equal(
    formatBudgetTitle("Jídlo", monthKey),
    `Jídlo na ${formatMonthName(monthKey, { month: "long" })}`,
  );
});

test("název rozpočtu jiného roku má i rok", () => {
  assert.equal(formatBudgetTitle("Jídlo", "2020-12"), "Jídlo na prosinec 2020");
});
