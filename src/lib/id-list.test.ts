import assert from "node:assert/strict";
import test from "node:test";

import { ActionError } from "./action-result";
import { parseIdList } from "./id-list";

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
