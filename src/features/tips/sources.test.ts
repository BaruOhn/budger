import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { TIPS } from "./catalog";
import { BUDGET_GUIDE, SAVINGS_GUIDE } from "./guides";
import { TIP_SOURCES } from "./sources";

describe("TIP_SOURCES", () => {
  it("okno „O aplikaci“ uvádí každý zdroj tipů a průvodců", () => {
    const listed = new Set(TIP_SOURCES.map((source) => source.url));

    const used = [
      ...TIPS.flatMap((tip) => (tip.kind === "finance" ? [tip.source] : [])),
      ...[BUDGET_GUIDE, SAVINGS_GUIDE].flatMap((guide) =>
        guide.slides.map((slide) => slide.source),
      ),
    ];

    for (const source of used) {
      assert.ok(listed.has(source.url), source.url);
    }
  });

  it("zdroje se v seznamu neopakují", () => {
    const urls = TIP_SOURCES.map((source) => source.url);

    assert.equal(new Set(urls).size, urls.length);
  });
});
