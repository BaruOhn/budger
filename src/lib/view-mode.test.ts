import assert from "node:assert/strict";

import test from "node:test";

import {
  findCookieValue,
  getViewModeCookieName,
  parseViewMode,
} from "./view-mode";

test("chybějící nebo neznámá hodnota je seznam", () => {
  assert.equal(parseViewMode(undefined), "list");
  assert.equal(parseViewMode("něco jiného"), "list");
  assert.equal(parseViewMode("grid"), "grid");
});

test("cookie se najde podle celého názvu", () => {
  const name = getViewModeCookieName("tags");

  const cookies = `x-${name}=list; budger-view-categories=list; ${name}=grid`;

  assert.equal(findCookieValue(cookies, name), "grid");
  assert.equal(findCookieValue("", name), undefined);
});
