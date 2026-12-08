import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { TIPS } from "./catalog";
import { buildDailyTips, dailyTipIndex } from "./daily-tip";

describe("TIPS", () => {
  it("má jedinečná ID", () => {
    const ids = TIPS.map((tip) => tip.id);

    assert.equal(new Set(ids).size, ids.length);
  });

  it("každý obecný tip má zdroj s odkazem https (rozhodnutí 8)", () => {
    for (const tip of TIPS) {
      if (tip.kind === "finance") {
        assert.ok(tip.source.label.trim(), tip.id);
        assert.match(tip.source.url, /^https:\/\//, tip.id);
      }
    }
  });

  it("odkazy do aplikace jsou relativní k peněžence", () => {
    for (const tip of TIPS) {
      if (tip.kind === "feature" && tip.link) {
        assert.doesNotMatch(tip.link.path, /^\//, tip.id);
      }
    }
  });
});

describe("dailyTipIndex", () => {
  it("je pro stejný den a peněženku stejný", () => {
    assert.equal(
      dailyTipIndex("2026-12-08", "wallet-a", 10),
      dailyTipIndex("2026-12-08", "wallet-a", 10),
    );
  });

  it("s dalším dnem se posune o jeden tip, i přes konec měsíce", () => {
    const first = dailyTipIndex("2026-12-31", "wallet-a", 10);

    assert.equal(dailyTipIndex("2027-01-01", "wallet-a", 10), (first + 1) % 10);
  });

  it("je vždy v rozsahu seznamu", () => {
    for (const walletId of ["a", "wallet-b", "cm0abc123"]) {
      const index = dailyTipIndex("2026-12-08", walletId, 7);

      assert.ok(index >= 0 && index < 7);
    }
  });

  it("u prázdného seznamu vrátí 0", () => {
    assert.equal(dailyTipIndex("2026-12-08", "wallet-a", 0), 0);
  });
});

describe("buildDailyTips", () => {
  it("bez nastaveného AI vynechá tip na asistenta", () => {
    const withAi = buildDailyTips({
      walletId: "w1",
      today: "2026-12-08",
      assistantEnabled: true,
    });

    const withoutAi = buildDailyTips({
      walletId: "w1",
      today: "2026-12-08",
      assistantEnabled: false,
    });

    assert.ok(withAi.items.some((tip) => tip.id === "feature-assistant"));
    assert.ok(!withoutAi.items.some((tip) => tip.id === "feature-assistant"));
    assert.equal(withoutAi.items.length, withAi.items.length - 1);
  });

  it("doplní adresu odkazu a zdroj jen obecným tipům", () => {
    const { items } = buildDailyTips({
      walletId: "w1",
      today: "2026-12-08",
      assistantEnabled: true,
      tips: [
        {
          id: "f",
          kind: "finance",
          text: "Rada",
          source: { label: "Zdroj", url: "https://example.test" },
        },
        {
          id: "a",
          kind: "feature",
          text: "Funkce",
          link: { label: "Rozpočty", path: "rozpocty" },
        },
        { id: "b", kind: "feature", text: "Bez odkazu" },
      ],
    });

    assert.deepEqual(
      items.map(({ source, link }) => ({ source, link })),
      [
        { source: { label: "Zdroj", url: "https://example.test" }, link: null },
        { source: null, link: { label: "Rozpočty", href: "/w1/rozpocty" } },
        { source: null, link: null },
      ],
    );
  });
});
