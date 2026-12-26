import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CONNECTION_ERROR_MESSAGE,
  callServerAction,
} from "./call-server-action";

test("vrátí výsledek server action beze změny", async () => {
  assert.deepEqual(
    await callServerAction(async () => ({ ok: true, data: 5 })),
    { ok: true, data: 5 },
  );
  assert.deepEqual(
    await callServerAction(async () => ({ ok: false, error: "Chyba" })),
    { ok: false, error: "Chyba" },
  );
});

test("výpadek spojení vrátí jako neúspěch s hláškou o spojení", async () => {
  const result = await callServerAction(async () => {
    throw new TypeError("Failed to fetch");
  });

  assert.deepEqual(result, { ok: false, error: CONNECTION_ERROR_MESSAGE });
});

test("přesměrování z akce propustí dál", async () => {
  const { redirect } = await import("next/navigation");

  await assert.rejects(
    callServerAction(async () => redirect("/jinam")),
    (error: Error) => error.message === "NEXT_REDIRECT",
  );
});
