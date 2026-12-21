import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "@/lib/action-result";

import { MAX_TAG_NAME_LENGTH } from "./constants";
import { parseTagInput } from "./validation";

test("název se ořízne a barva vrátí v zápisu z palety", () => {
  assert.deepEqual(parseTagInput({ name: " Dovolená ", color: "#6965a8" }), {
    name: "Dovolená",
    color: "#6965A8",
  });
});

test("chybějící nebo moc dlouhý název se odmítne", () => {
  for (const name of [
    "",
    "   ",
    null,
    42,
    "a".repeat(MAX_TAG_NAME_LENGTH + 1),
  ]) {
    assert.throws(() => parseTagInput({ name, color: "#6965A8" }), ActionError);
  }
});

test("barva mimo paletu nebo chybějící vstup se odmítne", () => {
  assert.throws(
    () => parseTagInput({ name: "Dovolená", color: "red" }),
    ActionError,
  );
  assert.throws(() => parseTagInput(undefined), ActionError);
});
