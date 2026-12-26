import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "./action-result";
import {
  MAX_NAME_LENGTH,
  parseRecordName,
  recordNameError,
} from "./record-name";

test("platný název nemá chybu a server ho vrátí oříznutý", () => {
  assert.equal(recordNameError("  Jídlo  ", "kategorie"), null);
  assert.equal(parseRecordName("  Jídlo  ", "kategorie"), "Jídlo");
  assert.equal(
    parseRecordName("a".repeat(MAX_NAME_LENGTH), "kategorie").length,
    50,
  );
});

test("prázdný název hlásí, co zadat", () => {
  for (const value of ["", "   "]) {
    assert.equal(recordNameError(value, "rozpočtu"), "Zadej název rozpočtu.");
  }
});

test("dlouhý název hlásí limit, mezery okolo se nepočítají", () => {
  const long = "a".repeat(MAX_NAME_LENGTH + 1);

  assert.equal(
    recordNameError(long, "štítku"),
    "Název štítku může mít maximálně 50 znaků.",
  );
  assert.equal(
    recordNameError(`  ${"a".repeat(MAX_NAME_LENGTH)}  `, "štítku"),
    null,
  );
});

test("server odmítne i hodnotu, která není text, se stejnou hláškou", () => {
  for (const value of [42, null, undefined, ""]) {
    assert.throws(
      () => parseRecordName(value, "cíle"),
      new ActionError("Zadej název cíle."),
    );
  }
});
