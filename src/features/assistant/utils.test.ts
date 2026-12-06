import assert from "node:assert/strict";

import test from "node:test";

import { createMessagePreview, stripMarkdown } from "./utils";

test("náhled je bez značek Markdownu", () => {
  assert.equal(
    createMessagePreview(
      "Za **jídlo** jsi utratil _nejvíc_ – zkus `rozpočet`.",
    ),
    "Za jídlo jsi utratil nejvíc – zkus rozpočet.",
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
