import assert from "node:assert/strict";
import test from "node:test";

import {
  createConversationTitle,
  createMessagePreview,
  stripMarkdown,
} from "./utils";

test("náhled je bez značek Markdownu", () => {
  assert.equal(
    createMessagePreview(
      "Za **jídlo** máš utraceno _nejvíc_ – zkus `rozpočet`.",
    ),
    "Za jídlo máš utraceno nejvíc – zkus rozpočet.",
  );
});

test("odrážky, nadpisy a odkazy se převedou na text", () => {
  assert.equal(
    createMessagePreview(
      "## Tipy\n- Méně **kávy**\n1. Víc [spoření](https://cnb.cz)",
    ),
    "Tipy Méně kávy Víc spoření",
  );
});

test("hvězdička a podtržítko uvnitř slova zůstanou", () => {
  assert.equal(stripMarkdown("2*3 a název_souboru"), "2*3 a název_souboru");
});

test("dlouhý náhled se zkrátí na 80 znaků", () => {
  const preview = createMessagePreview(`**${"a".repeat(100)}**`);

  assert.equal(preview, `${"a".repeat(80)}…`);
});

test("název konverzace z první otázky, dlouhou zkrátí na 48 znaků", () => {
  assert.equal(createConversationTitle("  Kde   ušetřit? "), "Kde ušetřit?");
  assert.equal(createConversationTitle("   "), "Nová konverzace");
  assert.equal(createConversationTitle("x".repeat(60)), `${"x".repeat(48)}…`);
});
