import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "./action-result";
import { parseIdList, parseRequiredId } from "./id-input";

test("vrátí seznam bez duplicit, chybějící seznam je prázdný", () => {
  assert.deepEqual(parseIdList(["a", "b", "a"], "Chyba."), ["a", "b"]);
  assert.deepEqual(parseIdList(undefined, "Chyba."), []);
  assert.deepEqual(parseIdList(null, "Chyba."), []);
});

test("jinou hodnotu než seznam neprázdných textů odmítne", () => {
  for (const value of ["a", [1], [""], [null], {}]) {
    assert.throws(
      () => parseIdList(value, "Chyba."),
      new ActionError("Chyba."),
    );
  }
});

test("povinné ID vrátí, prázdnou nebo jinou hodnotu odmítne", () => {
  assert.equal(parseRequiredId("c1", "Chyba."), "c1");

  for (const value of ["", undefined, null, 5, ["c1"]]) {
    assert.throws(
      () => parseRequiredId(value, "Chyba."),
      new ActionError("Chyba."),
    );
  }
});
