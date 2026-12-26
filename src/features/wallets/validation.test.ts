import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "@/lib/action-result";
import { MAX_NAME_LENGTH } from "@/lib/record-name";

import {
  parseOpeningBalance,
  parseWalletInput,
  parseWalletSetup,
} from "./validation";

const COLOR = "#6965A8";

test("název se ořízne a barva vrátí v zápisu z palety", () => {
  assert.deepEqual(
    parseWalletInput({ name: "  Osobní  ", color: " #6965a8 " }),
    { name: "Osobní", color: COLOR },
  );
});

test("prázdný nebo chybějící název se odmítne", () => {
  for (const name of ["", "   ", null, undefined, 42]) {
    assert.throws(() => parseWalletInput({ name, color: COLOR }), ActionError);
  }
});

test("název smí mít nejvýše povolenou délku", () => {
  const longest = "a".repeat(MAX_NAME_LENGTH);

  assert.equal(parseWalletInput({ name: longest, color: COLOR }).name, longest);

  assert.throws(
    () => parseWalletInput({ name: `${longest}a`, color: COLOR }),
    ActionError,
  );
});

test("barva mimo paletu se odmítne", () => {
  for (const color of ["#123456", "red", "", null, undefined]) {
    assert.throws(
      () => parseWalletInput({ name: "Osobní", color }),
      ActionError,
    );
  }
});

test("počáteční zůstatek smí být i záporný nebo nulový", () => {
  assert.equal(parseOpeningBalance(12500.5), 12500.5);
  assert.equal(parseOpeningBalance(-3000), -3000);
  assert.equal(Object.is(parseOpeningBalance(-0), 0), true);
});

test("neplatný počáteční zůstatek se odmítne", () => {
  for (const value of [null, undefined, "100", Number.NaN, 1.234, 1e12]) {
    assert.throws(() => parseOpeningBalance(value), ActionError);
  }
});

test("sada kategorií: výchozí, prázdná nebo kopie z peněženky", () => {
  assert.deepEqual(parseWalletSetup({ mode: "defaults" }), {
    mode: "defaults",
  });
  assert.deepEqual(parseWalletSetup({ mode: "empty", extra: 1 }), {
    mode: "empty",
  });
  assert.deepEqual(parseWalletSetup({ mode: "copy", sourceWalletId: "w1" }), {
    mode: "copy",
    sourceWalletId: "w1",
  });
});

test("chybějící nebo neplatná sada kategorií se odmítne", () => {
  for (const value of [
    undefined,
    null,
    "defaults",
    { mode: "other" },
    { mode: "copy" },
    { mode: "copy", sourceWalletId: "" },
    { mode: "copy", sourceWalletId: 42 },
  ]) {
    assert.throws(() => parseWalletSetup(value), ActionError);
  }
});
