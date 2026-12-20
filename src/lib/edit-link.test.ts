import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { editHref } from "./edit-link";

describe("editHref", () => {
  it("přidá k adrese parametr úpravy a další parametry", () => {
    assert.equal(
      editHref("/w1/transakce/pravidelne", "p1"),
      "/w1/transakce/pravidelne?upravit=p1",
    );
    assert.equal(
      editHref("/w1/transakce", "t 1", { month: "2026-12" }),
      "/w1/transakce?month=2026-12&upravit=t+1",
    );
  });
});
