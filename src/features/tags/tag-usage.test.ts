import assert from "node:assert/strict";

import test from "node:test";

import { describeTagUsage } from "./tag-usage";

test("popis použití štítku", () => {
  assert.equal(describeTagUsage({ transactions: 1, total: 1 }), "1 transakce");
  assert.equal(
    describeTagUsage({ transactions: 0, total: 0 }),
    "Zatím nepoužitý",
  );
});
