import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";

import { ActionError, runAction } from "./action-result";

// Nečekané chyby se zapisují do logu, výpis testů by rušily.
function muteErrorLog(t: TestContext) {
  return t.mock.method(console, "error", () => {}).mock;
}

test("úspěšná akce vrátí svá data", async () => {
  assert.deepEqual(await runAction(async () => ({ id: "abc" })), {
    ok: true,
    data: { id: "abc" },
  });
  assert.deepEqual(await runAction(async () => {}), {
    ok: true,
    data: undefined,
  });
});

test("text ActionError se ukáže uživateli a do logu se nezapíše", async (t) => {
  const log = muteErrorLog(t);
  const result = await runAction(async () => {
    throw new ActionError("Zadej název peněženky.");
  });

  assert.deepEqual(result, { ok: false, error: "Zadej název peněženky." });
  assert.equal(log.callCount(), 0);
});

test("text nečekané chyby zůstane jen v logu", async (t) => {
  const log = muteErrorLog(t);
  const error = new Error("connect ECONNREFUSED database:5432");
  const result = await runAction(async () => {
    throw error;
  });

  assert.deepEqual(result, {
    ok: false,
    error: "Došlo k neočekávané chybě. Zkus to prosím znovu.",
  });
  assert.deepEqual(
    log.calls.map((call) => call.arguments),
    [["[SERVER_ACTION]", error]],
  );
});

test("porušený cizí klíč ohlásí souběžnou změnu", async (t) => {
  const log = muteErrorLog(t);
  const result = await runAction(async () => {
    throw Object.assign(new Error("Foreign key constraint"), { code: "P2003" });
  });

  assert.deepEqual(result, {
    ok: false,
    error:
      "Související záznam byl mezitím změněn nebo smazán. Obnov stránku a zkus to znovu.",
  });
  assert.equal(log.callCount(), 1);
});

test("přesměrování a nenalezenou stránku předá Next.js", async (t) => {
  const log = muteErrorLog(t);
  const { notFound, redirect } = await import("next/navigation");

  await assert.rejects(
    runAction(async () => redirect("/jinam")),
    (error: Error) => error.message === "NEXT_REDIRECT",
  );
  await assert.rejects(
    runAction(async () => notFound()),
    (error: Error) => error.message.startsWith("NEXT_HTTP_ERROR_FALLBACK"),
  );
  assert.equal(log.callCount(), 0);
});
