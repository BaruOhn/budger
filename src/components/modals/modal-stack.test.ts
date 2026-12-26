import assert from "node:assert/strict";
import { test } from "node:test";

import { isTopMostModal, registerModal, unregisterModal } from "./modal-stack";

test("nejvýš je naposledy otevřené okno", () => {
  registerModal("formular");
  registerModal("dotaz");

  assert.equal(isTopMostModal("dotaz"), true);
  assert.equal(isTopMostModal("formular"), false);

  unregisterModal("dotaz");
  assert.equal(isTopMostModal("formular"), true);

  unregisterModal("formular");
});

test("znovu otevřené okno se přesune na vrchol", () => {
  registerModal("prvni");
  registerModal("druhe");
  registerModal("prvni");

  assert.equal(isTopMostModal("prvni"), true);

  unregisterModal("prvni");
  assert.equal(isTopMostModal("druhe"), true);

  unregisterModal("druhe");
  assert.equal(isTopMostModal("druhe"), false);
});
