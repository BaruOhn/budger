import assert from "node:assert/strict";

import test from "node:test";

import { assertTagsUsable } from "./usable-tags";

const active = { id: "active", archivedAt: null };

const archived = { id: "old", archivedAt: new Date() };

test("aktivní štítky projdou", () => {
  assert.doesNotThrow(() => assertTagsUsable(["active"], [active]));
});

test("chybějící štítek (jiná peněženka) se odmítne", () => {
  assert.throws(
    () => assertTagsUsable(["active", "cizí"], [active]),
    /neexistuje nebo nepatří/,
  );
});

test("archivovaný štítek lze jen ponechat, ne nově přiřadit", () => {
  assert.throws(
    () => assertTagsUsable(["old"], [archived]),
    /Archivovaný štítek/,
  );

  assert.doesNotThrow(() =>
    assertTagsUsable(["old"], [archived], { allowArchived: new Set(["old"]) }),
  );
});
