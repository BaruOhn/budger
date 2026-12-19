import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import test from "node:test";

import { cn } from "./utils";

test("pozdější třída přebije dřívější a prázdné hodnoty se přeskočí", () => {
  assert.equal(cn("px-4", false, null, ["px-2"]), "px-2");
});

const css = readFileSync(
  new URL("../styles/globals.css", import.meta.url),
  "utf8",
);

// Každé jméno z globals.css musí `cn()` znát, jinak by nechalo obě třídy.
for (const [token, utility] of [
  ["radius", "rounded"],
  ["shadow", "shadow"],
] as const) {
  test(`cn() zná všechna jména ${utility}-* z globals.css`, () => {
    const names = [
      ...css.matchAll(new RegExp(`^  --${token}-([a-z]+):`, "gm")),
    ].map(([, name]) => name);

    assert.ok(names.length > 0);

    for (const name of names) {
      const className = `${utility}-${name}`;

      assert.equal(cn(`${utility}-none`, className), className);
      assert.equal(cn(className, `${utility}-none`), `${utility}-none`);
    }
  });
}
