import assert from "node:assert/strict";

import test from "node:test";

import { ActionError } from "@/lib/action-result";

import { MAX_WALLET_NAME_LENGTH, parseWalletInput } from "./validation";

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
  const longest = "a".repeat(MAX_WALLET_NAME_LENGTH);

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
