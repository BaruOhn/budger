import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { BUDGET_GUIDE, SAVINGS_GUIDE } from "./guides";

const GUIDES = [BUDGET_GUIDE, SAVINGS_GUIDE];

describe("průvodci", () => {
  it("okna mají jedinečná ID napříč průvodci", () => {
    const ids = GUIDES.flatMap((guide) => guide.slides.map((s) => s.id));

    assert.equal(new Set(ids).size, ids.length);
  });

  it("každé okno má nadpis, text, obrázek s popisem a zdroj ČNB", () => {
    for (const guide of GUIDES) {
      assert.ok(guide.slides.length > 0, guide.id);

      for (const slide of guide.slides) {
        assert.ok(slide.title.trim(), slide.id);
        assert.ok(slide.paragraphs.length > 0, slide.id);
        assert.ok(
          slide.paragraphs.every((paragraph) => paragraph.trim()),
          slide.id,
        );
        assert.match(slide.image.src, /^\/images\//, slide.id);
        assert.ok(slide.image.alt.trim(), slide.id);
        assert.match(
          slide.source.url,
          /^https:\/\/www\.penizenauteku\.cz\//,
          slide.id,
        );
      }
    }
  });

  it("obrázky oken existují ve složce public (překlep v názvu = chyba)", () => {
    for (const guide of GUIDES) {
      for (const slide of guide.slides) {
        assert.ok(
          existsSync(join(process.cwd(), "public", slide.image.src)),
          `${slide.id}: ${slide.image.src}`,
        );
      }
    }
  });
});
