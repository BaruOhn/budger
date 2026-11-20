import assert from "node:assert/strict";

import test from "node:test";

import {
  DEFAULT_COLORS,
  normalizeDefaultColor,
  parsePaletteColor,
} from "./defaultColors";

const paletteColor = DEFAULT_COLORS[0];

test("barva z palety se vrátí v zápisu palety", () => {
  assert.equal(normalizeDefaultColor(paletteColor), paletteColor);

  // Na velikosti písmen a okolních mezerách nezáleží.
  assert.equal(
    normalizeDefaultColor(`  ${paletteColor.toLowerCase()} `),
    paletteColor,
  );
});

test("barva mimo paletu nebo jiný typ hodnoty vrátí null", () => {
  assert.equal(normalizeDefaultColor("#123456"), null);

  assert.equal(normalizeDefaultColor(""), null);

  assert.equal(normalizeDefaultColor(undefined), null);

  assert.equal(normalizeDefaultColor(42), null);
});

test("parsePaletteColor odmítne barvu mimo paletu srozumitelnou chybou", () => {
  assert.equal(parsePaletteColor(paletteColor.toLowerCase()), paletteColor);

  assert.throws(() => parsePaletteColor("#123456"), {
    message: "Vyberte barvu z nabízené palety.",
  });
});
