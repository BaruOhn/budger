import assert from "node:assert/strict";
import test from "node:test";

import { compareCzech, sortByCzechName } from "./czech-sort";

test("řadí podle české abecedy, ne podle kódu znaku", () => {
  assert.deepEqual(
    sortByCzechName(
      ["Drogerie", "Dárky", "Doprava", "Zdraví", "Zábava"],
      (name) => name,
    ),
    ["Dárky", "Doprava", "Drogerie", "Zábava", "Zdraví"],
  );
});

test("„ch“ je za „h“ a „č“ za „c“", () => {
  assert.deepEqual(
    ["Chovatelství", "Hobby", "Cestování", "Čistota", "Investice"].sort(
      compareCzech,
    ),
    ["Cestování", "Čistota", "Hobby", "Chovatelství", "Investice"],
  );
});

test("původní pole nemění", () => {
  const names = ["b", "a"];

  sortByCzechName(names, (name) => name);

  assert.deepEqual(names, ["b", "a"]);
});
