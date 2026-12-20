import assert from "node:assert/strict";

import test from "node:test";

import { filterTagOptions } from "./filter-tag-options";

const tags = ["Zábava", "čtení", "Cestování", "Děti", "Šperky"].map(
  (label) => ({ label }),
);

const labels = (query: string) =>
  filterTagOptions(tags, query).map((tag) => tag.label);

test("bez hledání jsou všechny štítky podle české abecedy", () => {
  assert.deepEqual(labels(""), [
    "Cestování",
    "čtení",
    "Děti",
    "Šperky",
    "Zábava",
  ]);
});

test("hledání nerozlišuje diakritiku ani velikost písmen", () => {
  assert.deepEqual(labels("CTENI"), ["čtení"]);
  assert.deepEqual(labels("šper"), ["Šperky"]);
});

test("nic neodpovídá", () => {
  assert.deepEqual(labels("auto"), []);
});

test("původní seznam zůstane beze změny", () => {
  labels("");

  assert.equal(tags[0].label, "Zábava");
});
