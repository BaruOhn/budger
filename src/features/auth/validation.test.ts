import assert from "node:assert/strict";

import test from "node:test";

import { ActionError } from "@/lib/action-result";

import { parseEmail, parseNewPassword } from "./validation";

test("e-mail se ořízne a převede na malá písmena", () => {
  assert.equal(
    parseEmail("  Jana.Novakova@Example.CZ "),
    "jana.novakova@example.cz",
  );
});

test("neplatný nebo chybějící e-mail se odmítne", () => {
  for (const value of [
    "",
    "   ",
    "jana",
    "jana@example",
    "ja na@example.cz",
    null,
  ]) {
    assert.throws(() => parseEmail(value), ActionError);
  }
});

test("heslo kratší než 8 znaků se odmítne", () => {
  assert.throws(() => parseNewPassword("1234567"), ActionError);

  assert.equal(parseNewPassword("12345678"), "12345678");
});

test("heslo delší než 72 bajtů se odmítne", () => {
  assert.equal(parseNewPassword("a".repeat(72)), "a".repeat(72));

  assert.throws(() => parseNewPassword("a".repeat(73)), ActionError);

  // „ř“ zabírá v UTF-8 dva bajty, 37 znaků = 74 bajtů.
  assert.throws(() => parseNewPassword("ř".repeat(37)), ActionError);
});
