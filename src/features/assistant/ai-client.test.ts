import assert from "node:assert/strict";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { test, type TestContext } from "node:test";

import { ActionError } from "@/lib/action-result";

import { askAssistantModel } from "./ai-client";

// Limit pro testy, které na vypršení času čekají.
const SHORT_TIMEOUT_SECONDS = 0.3;

/*
 * Místo modelu odpovídá místní server, `respond` určí jak. Výchozí limit
 * je delší, aby odpověď stihl i vytížený počítač.
 */
async function askFakeModel(
  t: TestContext,
  respond: RequestListener,
  timeoutSeconds = 30,
) {
  const server = createServer(respond);

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  const { port } = server.address() as AddressInfo;
  const originalEnv = { ...process.env };

  process.env.AI_BASE_URL = `http://127.0.0.1:${port}`;
  process.env.AI_MODEL = "test";
  process.env.AI_API_KEY = "";
  process.env.AI_TIMEOUT_SECONDS = String(timeoutSeconds);

  t.after(() => {
    process.env = originalEnv;
    server.closeAllConnections();
    server.close();
  });

  // Chyby poskytovatele zapisuje klient do logu, výpis testů by rušily.
  t.mock.method(console, "error", () => {});

  return askAssistantModel([{ role: "user", content: "Ahoj" }]);
}

const actionError = (text: RegExp) => (error: unknown) =>
  error instanceof ActionError && text.test(error.message);

test("vrátí text odpovědi modelu", async (t) => {
  const answer = await askFakeModel(t, (_request, response) => {
    response.end(
      JSON.stringify({ choices: [{ message: { content: " Ahoj! " } }] }),
    );
  });

  assert.equal(answer, "Ahoj!");
});

test("model neodpoví vůbec: ohlásí vypršení času", async (t) => {
  await assert.rejects(
    askFakeModel(t, () => {}, SHORT_TIMEOUT_SECONDS),
    actionError(/neodpověděl včas/),
  );
});

test("model se zasekne uprostřed odpovědi: ohlásí vypršení času", async (t) => {
  await assert.rejects(
    askFakeModel(
      t,
      (_request, response) => {
        response.write('{"choices":');
      },
      SHORT_TIMEOUT_SECONDS,
    ),
    actionError(/neodpověděl včas/),
  );
});

test("spojení se přeruší uprostřed odpovědi: ohlásí chybu spojení", async (t) => {
  await assert.rejects(
    askFakeModel(t, (_request, response) => {
      response.write('{"choices":', () => response.destroy());
    }),
    actionError(/Nepodařilo se spojit/),
  );
});
