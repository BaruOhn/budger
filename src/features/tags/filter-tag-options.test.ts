import assert from "node:assert/strict";
import test from "node:test";

import { filterTagOptions } from "./filter-tag-options";

const tags = ["Zábava", "čtení", "Cestování", "Děti", "Šperky"].map((name) => ({
  name,
}));

const names = (query: string) =>
  filterTagOptions(tags, query).map((tag) => tag.name);

test("bez hledání jsou všechny štítky podle české abecedy", () => {
  assert.deepEqual(names(""), [
    "Cestování",
    "čtení",
    "Děti",
    "Šperky",
    "Zábava",
  ]);
});

test("hledání nerozlišuje diakritiku ani velikost písmen", () => {
  assert.deepEqual(names("CTENI"), ["čtení"]);
  assert.deepEqual(names("šper"), ["Šperky"]);
});

test("nic neodpovídá", () => {
  assert.deepEqual(names("auto"), []);
});

test("původní seznam zůstane beze změny", () => {
  names("");

  assert.equal(tags[0].name, "Zábava");
});
