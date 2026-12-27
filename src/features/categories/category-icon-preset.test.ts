import assert from "node:assert/strict";
import test from "node:test";

import {
  CATEGORY_ICON_GROUP_LABELS,
  CATEGORY_ICON_PRESET,
  getCategoryIconDefinition,
  isCategoryIconId,
  parseCategoryIconId,
} from "./category-icon-preset";

test("každá ikona má jedinečné ID a skupinu, kterou výběr zná", () => {
  const ids = CATEGORY_ICON_PRESET.map((icon) => icon.id);

  assert.equal(new Set(ids).size, ids.length);

  for (const icon of CATEGORY_ICON_PRESET) {
    assert.ok(icon.group in CATEGORY_ICON_GROUP_LABELS, icon.id);
  }
});

test("klíčová slova jsou malými písmeny, aby je hledání našlo", () => {
  for (const icon of CATEGORY_ICON_PRESET) {
    assert.ok(icon.keywords.length > 0, icon.id);

    for (const keyword of icon.keywords) {
      assert.equal(keyword, keyword.toLowerCase(), `${icon.id}: ${keyword}`);
    }
  }
});

test("každá skupina má aspoň jednu ikonu", () => {
  const groups = new Set(CATEGORY_ICON_PRESET.map((icon) => icon.group));

  for (const group of Object.keys(CATEGORY_ICON_GROUP_LABELS)) {
    assert.ok(groups.has(group as never), group);
  }
});

test("neznámou ikonu z databáze nahradí výchozí ikona typu", () => {
  assert.equal(isCategoryIconId("car"), true);
  assert.equal(isCategoryIconId("neexistuje"), false);
  assert.equal(parseCategoryIconId("car", "expense"), "car");
  assert.equal(parseCategoryIconId("neexistuje", "expense"), "other-expense");
  assert.equal(parseCategoryIconId("neexistuje", "income"), "other-income");
});

test("definice ikony vrátí její popisek a skupinu", () => {
  assert.equal(getCategoryIconDefinition("children").label, "Děti");
  assert.equal(getCategoryIconDefinition("phone").group, "technology");
});
