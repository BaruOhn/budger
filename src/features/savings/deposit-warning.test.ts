import assert from "node:assert/strict";

import test from "node:test";

import {
  availableForDeposit,
  depositExceedsAvailable,
} from "./deposit-warning";

test("vklad vyšší než volné peníze upozorní, nižší ne", () => {
  assert.equal(depositExceedsAvailable(1500, 1200), true);
  assert.equal(depositExceedsAvailable(1200, 1200), false);
  assert.equal(depositExceedsAvailable(500, 1200), false);
});

test("bez platné částky se neupozorňuje", () => {
  assert.equal(depositExceedsAvailable(null, -300), false);
  assert.equal(depositExceedsAvailable(0, -300), false);
});

test("při záporném zůstatku upozorní každý vklad", () => {
  assert.equal(depositExceedsAvailable(1, -300), true);
});

test("při úpravě vkladu se jeho původní částka počítá k volným penězům", () => {
  // Zůstatek 200 Kč už má odečtený upravovaný vklad 1 000 Kč.
  assert.equal(availableForDeposit(200, 1000), 1200);
  assert.equal(
    depositExceedsAvailable(1100, availableForDeposit(200, 1000)),
    false,
  );
  assert.equal(
    depositExceedsAvailable(1300, availableForDeposit(200, 1000)),
    true,
  );
});
