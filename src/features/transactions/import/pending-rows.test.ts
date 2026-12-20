import assert from "node:assert/strict";

import test from "node:test";

import { groupRowsByTagIdsWithout } from "./pending-rows";

test("řádky se seskupí podle štítků, které jim po odebrání zbudou", () => {
  const groups = groupRowsByTagIdsWithout(
    [
      { id: "row-1", tagIds: ["tag-a"] },
      { id: "row-2", tagIds: ["tag-a", "tag-b"] },
      { id: "row-3", tagIds: ["tag-b", "tag-a"] },
      { id: "row-4", tagIds: ["tag-a", "tag-b"] },
      { id: "row-5", tagIds: ["tag-a"] },
    ],
    "tag-a",
  );

  assert.deepEqual(groups, [
    { tagIds: [], rowIds: ["row-1", "row-5"] },
    { tagIds: ["tag-b"], rowIds: ["row-2", "row-3", "row-4"] },
  ]);
});

test("pořadí ostatních štítků zůstane zachované", () => {
  const groups = groupRowsByTagIdsWithout(
    [
      { id: "row-1", tagIds: ["tag-c", "tag-a", "tag-b"] },
      { id: "row-2", tagIds: ["tag-b", "tag-a", "tag-c"] },
    ],
    "tag-a",
  );

  assert.deepEqual(groups, [
    { tagIds: ["tag-c", "tag-b"], rowIds: ["row-1"] },
    { tagIds: ["tag-b", "tag-c"], rowIds: ["row-2"] },
  ]);
});

test("bez řádků nevznikne žádná skupina", () => {
  assert.deepEqual(groupRowsByTagIdsWithout([], "tag-a"), []);
});
