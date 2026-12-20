import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import test from "node:test";

import { contrastRatio } from "@/lib/display-color";

import { THEME_COLORS } from "./theme-colors";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

// Tokeny jednoho motivu (`--název: hodnota;`) z prvního bloku selektoru.
function readTokens(selector: string): Map<string, string> {
  const start = css.indexOf(`\n${selector} {`);

  assert.notEqual(start, -1, `V globals.css chybí blok ${selector}`);

  const block = css.slice(start, css.indexOf("\n}", start));

  return new Map(
    [...block.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm)].map(
      ([, name, value]) => [name, value.trim().toLowerCase()],
    ),
  );
}

for (const [theme, selector] of [
  ["light", ":root"],
  ["dark", ".dark"],
] as const) {
  test(`opsané barvy (${theme}) odpovídají tokenům v globals.css`, () => {
    const tokens = readTokens(selector);

    for (const [name, value] of Object.entries(THEME_COLORS[theme])) {
      assert.equal(value.toLowerCase(), tokens.get(name), `--${name}`);
    }
  });
}

test("tmavý motiv nepřidává barvu, kterou světlý nezná", () => {
  const light = readTokens(":root");

  const onlyDark = [...readTokens(".dark").keys()].filter(
    (name) => !light.has(name),
  );

  assert.deepEqual(onlyDark, []);
});

test("fialový text je v tmavém motivu čitelný na všech běžných plochách", () => {
  const dark = readTokens(".dark");

  for (const surface of [
    "background",
    "surface",
    "surface-subtle",
    "surface-hover",
    "primary-subtle",
  ]) {
    const ratio = contrastRatio(
      dark.get("primary-text") ?? "",
      dark.get(surface) ?? "",
    );

    assert.ok(ratio >= 4.5, `${surface}: ${ratio.toFixed(2)} : 1`);
  }
});
