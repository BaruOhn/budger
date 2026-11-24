import assert from "node:assert/strict";

import test from "node:test";

import {
  hasPrismaErrorCode,
  isForeignKeyConstraintError,
  isUniqueConstraintError,
  isWriteConflictError,
  retryOnWriteConflict,
} from "./prisma-errors";

const writeConflict = Object.assign(new Error("conflict"), { code: "P2034" });

test("chyby se rozpoznají podle kódu", () => {
  assert.equal(isWriteConflictError(writeConflict), true);

  assert.equal(isUniqueConstraintError({ code: "P2002" }), true);

  assert.equal(isUniqueConstraintError(writeConflict), false);

  assert.equal(isForeignKeyConstraintError({ code: "P2003" }), true);

  assert.equal(isForeignKeyConstraintError({ code: "P2002" }), false);

  assert.equal(hasPrismaErrorCode(new Error("bez kódu"), "P2034"), false);

  assert.equal(hasPrismaErrorCode(null, "P2034"), false);

  assert.equal(hasPrismaErrorCode("P2034", "P2034"), false);
});

test("konflikt zápisu se zopakuje a další pokus uspěje", async () => {
  let calls = 0;

  const result = await retryOnWriteConflict(async () => {
    calls += 1;

    if (calls < 3) throw writeConflict;

    return "hotovo";
  });

  assert.equal(result, "hotovo");

  assert.equal(calls, 3);
});

test("po vyčerpání pokusů se předá poslední konflikt", async () => {
  let calls = 0;

  await assert.rejects(
    retryOnWriteConflict(async () => {
      calls += 1;

      throw writeConflict;
    }),
    writeConflict,
  );

  assert.equal(calls, 3);
});

test("jiná chyba se neopakuje", async () => {
  let calls = 0;

  const otherError = new Error("jiná chyba");

  await assert.rejects(
    retryOnWriteConflict(async () => {
      calls += 1;

      throw otherError;
    }),
    otherError,
  );

  assert.equal(calls, 1);
});
