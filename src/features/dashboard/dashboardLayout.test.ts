import assert from "node:assert/strict";

import test from "node:test";

import { splitIntoColumns } from "./dashboardLayout";

const card = (name: string, height: number) => ({ card: name, height });

test("karta jde do kratšího sloupce, při shodě do levého", () => {
  assert.deepEqual(
    splitIntoColumns([
      card("a", 300),
      card("b", 300),
      card("c", 200),
      card("d", 300),
      card("e", 100),
    ]),
    [
      ["a", "c", "e"],
      ["b", "d"],
    ],
  );
});

test("dlouhá karta vyváží několik krátkých", () => {
  assert.deepEqual(
    splitIntoColumns([
      card("rozpočet", 600),
      card("cíl", 200),
      card("platby", 200),
      card("tip", 120),
    ]),
    [["rozpočet"], ["cíl", "platby", "tip"]],
  );
});

test("jedna karta je v levém sloupci, žádná karta nic nevytvoří", () => {
  assert.deepEqual(splitIntoColumns([card("a", 100)]), [["a"], []]);
  assert.deepEqual(splitIntoColumns([]), [[], []]);
});
