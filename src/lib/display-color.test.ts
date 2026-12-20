import assert from "node:assert/strict";

import test from "node:test";

import { DEFAULT_COLORS } from "./default-colors";
import {
  chartDisplayColor,
  contrastRatio,
  displayColor,
  displayColorWithAlpha,
  getLightThemeShade,
} from "./display-color";

const LIGHT_SURFACE = "#f7f7fc";

test("každá barva palety má ve světlém motivu kontrast aspoň 3 : 1", () => {
  for (const color of DEFAULT_COLORS) {
    assert.ok(
      contrastRatio(getLightThemeShade(color), LIGHT_SURFACE) >= 3,
      `${color} → ${getLightThemeShade(color)}`,
    );
  }
});

test("dostatečně tmavá barva zůstává beze změny", () => {
  assert.equal(getLightThemeShade("#6965A8"), "#6965A8");
  assert.equal(displayColor("#6965A8"), "#6965A8");
});

test("pastelová barva se ztmaví jen tak, aby kontrast právě stačil", () => {
  const shade = getLightThemeShade("#84DCC6");

  assert.notEqual(shade, "#84DCC6");

  const ratio = contrastRatio(shade, LIGHT_SURFACE);

  assert.ok(ratio >= 3 && ratio < 3.2, `kontrast ${ratio}`);
});

test("displayColor vybírá odstín podle motivu přes light-dark()", () => {
  assert.equal(
    displayColor("#84DCC6"),
    `light-dark(${getLightThemeShade("#84DCC6")}, #84DCC6)`,
  );
});

test("průhledná varianta míchá zobrazovanou barvu s průhlednou", () => {
  assert.equal(
    displayColorWithAlpha("#6965A8", 20),
    "color-mix(in srgb, #6965A8 20%, transparent)",
  );
});

test("graf dostane tmavší odstín jen ve světlém motivu", () => {
  assert.equal(
    chartDisplayColor("#A7D977", true),
    getLightThemeShade("#A7D977"),
  );
  assert.equal(chartDisplayColor("#A7D977", false), "#A7D977");
});

test("neplatnou barvu (např. currentColor) vrací beze změny", () => {
  assert.equal(getLightThemeShade("currentColor"), "currentColor");
  assert.equal(displayColor("currentColor"), "currentColor");
});
