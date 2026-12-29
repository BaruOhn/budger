import assert from "node:assert/strict";
import test from "node:test";

import {
  clearFieldErrors,
  hasFieldError,
  type FieldErrors,
} from "./form-errors";

test("formulář má chybu, jen když ji má některé pole", () => {
  assert.equal(hasFieldError({}), false);
  assert.equal(hasFieldError({ name: null, amount: undefined }), false);
  assert.equal(hasFieldError({ name: null, amount: "Chyba částky" }), true);
});

test("vybraná pole přijdou o chybu, ostatní ji ponechají", () => {
  const errors = { amount: "Chyba částky", endsAt: "Chyba data" };

  assert.deepEqual(clearFieldErrors(errors, ["endsAt"]), {
    amount: "Chyba částky",
  });
});

test("bez chyb k smazání zůstane stejný objekt", () => {
  const errors: FieldErrors<"amount" | "endsAt"> = {
    amount: "Chyba částky",
    endsAt: null,
  };

  assert.equal(clearFieldErrors(errors, ["endsAt"]), errors);
});
