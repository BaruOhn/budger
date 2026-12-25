import assert from "node:assert/strict";
import test from "node:test";

import { buildAssistantMessages } from "./prompts";
import type { AssistantWalletContext } from "./types";

const CONTEXT = { wallet: { name: "Domácnost" } } as AssistantWalletContext;

test("pokyny, kontext jako JSON a pak historie konverzace", () => {
  const messages = buildAssistantMessages({
    context: CONTEXT,
    messages: [
      { id: "m1", role: "user", content: "Kde ušetřit?", createdAt: "x" },
      { role: "assistant", content: "Na jídle." },
    ],
  });

  assert.equal(messages[0].role, "system");
  assert.match(messages[0].content, /tykej/);
  assert.equal(messages[1].role, "user");
  assert.ok(messages[1].content.endsWith(JSON.stringify(CONTEXT)));
  assert.deepEqual(messages.slice(2), [
    { role: "user", content: "Kde ušetřit?" },
    { role: "assistant", content: "Na jídle." },
  ]);
});
