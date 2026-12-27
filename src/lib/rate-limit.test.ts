import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "./action-result";
import {
  RATE_LIMITS,
  RateLimiter,
  enforceRateLimit,
  getClientIp,
  rateLimitMessage,
} from "./rate-limit";

const RULE = { limit: 3, windowSeconds: 60 };

// Limiter s ručně posouvaným časem, aby testy nemusely čekat.
function createLimiter() {
  const clock = { now: 1_000_000 };

  const limiter = new RateLimiter(() => clock.now);

  return { limiter, clock };
}

test("povolí pokusy do limitu a další odmítne", () => {
  const { limiter } = createLimiter();

  for (let attempt = 0; attempt < RULE.limit; attempt += 1) {
    assert.equal(limiter.consume("a", RULE).allowed, true);
  }

  assert.deepEqual(limiter.consume("a", RULE), {
    allowed: false,
    retryAfterSeconds: 60,
  });
});

test("po vypršení okna se počítá znovu od nuly", () => {
  const { limiter, clock } = createLimiter();

  for (let attempt = 0; attempt < RULE.limit; attempt += 1) {
    limiter.consume("a", RULE);
  }

  clock.now += 59_000;

  assert.deepEqual(limiter.consume("a", RULE), {
    allowed: false,
    retryAfterSeconds: 1,
  });

  clock.now += 1_000;

  assert.equal(limiter.consume("a", RULE).allowed, true);
});

test("odmítnutý pokus blokaci neprodlužuje", () => {
  const { limiter, clock } = createLimiter();

  for (let attempt = 0; attempt < RULE.limit; attempt += 1) {
    limiter.consume("a", RULE);
  }

  clock.now += 30_000;

  assert.equal(limiter.consume("a", RULE).retryAfterSeconds, 30);

  clock.now += 30_000;

  assert.equal(limiter.consume("a", RULE).allowed, true);
});

test("různé klíče mají oddělená počítadla", () => {
  const { limiter } = createLimiter();

  for (let attempt = 0; attempt < RULE.limit; attempt += 1) {
    limiter.consume("a", RULE);
  }

  assert.equal(limiter.consume("a", RULE).allowed, false);
  assert.equal(limiter.consume("b", RULE).allowed, true);
});

test("reset počítadlo vynuluje", () => {
  const { limiter } = createLimiter();

  for (let attempt = 0; attempt < RULE.limit; attempt += 1) {
    limiter.consume("a", RULE);
  }

  limiter.reset("a");

  assert.equal(limiter.consume("a", RULE).allowed, true);
});

test("překročený limit skončí chybou s dobou čekání", () => {
  for (let i = 0; i < RATE_LIMITS.registerPerIp.limit; i++) {
    enforceRateLimit("registerPerIp", "203.0.113.1");
  }

  assert.throws(
    () => enforceRateLimit("registerPerIp", "203.0.113.1"),
    (error) =>
      error instanceof ActionError &&
      error.message === "Příliš mnoho pokusů. Zkus to znovu za 1 hodinu.",
  );

  // Jiná adresa má vlastní počítadlo.
  enforceRateLimit("registerPerIp", "203.0.113.2");
});

test("hláška uvádí dobu čekání česky", () => {
  assert.match(rateLimitMessage(30), /za chvíli\.$/);
  assert.match(rateLimitMessage(60), /za 1 minutu\.$/);
  assert.match(rateLimitMessage(61), /za 2 minuty\.$/);
  assert.match(rateLimitMessage(15 * 60), /za 15 minut\.$/);
  assert.match(rateLimitMessage(60 * 60), /za 1 hodinu\.$/);
  assert.match(rateLimitMessage(24 * 60 * 60), /za 24 hodin\.$/);
});

test("IP adresa klienta je poslední položka X-Forwarded-For", () => {
  const ip = (value?: string) =>
    getClientIp(new Headers(value ? { "x-forwarded-for": value } : {}));

  assert.equal(ip("203.0.113.7"), "203.0.113.7");
  assert.equal(ip("1.2.3.4, 203.0.113.7"), "203.0.113.7");
  assert.equal(ip(" 1.2.3.4 ,203.0.113.7 , "), "203.0.113.7");
  assert.equal(ip(), "unknown");
});
