import assert from "node:assert/strict";
import test from "node:test";

import { createLinkKey, isLinkKeyValid } from "./link-key";

test("nový klíč je náhodný a ukládá se jen jeho hash", () => {
  const first = createLinkKey();
  const second = createLinkKey();

  assert.notEqual(first.key, second.key);
  assert.match(first.key, /^[A-Za-z0-9_-]{43}$/);
  assert.match(first.keyHash, /^[0-9a-f]{64}$/);
});

test("sedí jen správný klíč", () => {
  const { key, keyHash } = createLinkKey();

  assert.equal(isLinkKeyValid(keyHash, key), true);
  assert.equal(isLinkKeyValid(keyHash, `${key}x`), false);
  assert.equal(isLinkKeyValid(keyHash, ""), false);
  assert.equal(isLinkKeyValid(keyHash, undefined), false);
  assert.equal(isLinkKeyValid(keyHash, [key]), false);
});

test("poškozený hash v databázi klíč odmítne a nespadne", () => {
  const { key, keyHash } = createLinkKey();

  assert.equal(isLinkKeyValid("", key), false);
  assert.equal(isLinkKeyValid(keyHash.slice(0, 10), key), false);
});

// Jiný výpočet by zneplatnil všechny dosud vydané odkazy.
test("hash je SHA-256 zapsaný šestnáctkově", () => {
  assert.equal(
    isLinkKeyValid(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      "abc",
    ),
    true,
  );
});
