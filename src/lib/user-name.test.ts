import assert from "node:assert/strict";

import test from "node:test";

import { formatUserName } from "./user-name";

test("celé jméno z obou částí", () => {
  assert.equal(
    formatUserName({ firstName: "Anna Marie", lastName: "Nováková" }),
    "Anna Marie Nováková",
  );
});

test("jen jedna vyplněná část", () => {
  assert.equal(formatUserName({ firstName: "Jan", lastName: null }), "Jan");
  assert.equal(formatUserName({ firstName: " ", lastName: "Novák" }), "Novák");
});

test("bez jména null – zobrazí se e-mail", () => {
  assert.equal(formatUserName({ firstName: null, lastName: null }), null);
});
