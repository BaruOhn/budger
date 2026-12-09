import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  describeMemberNews,
  summarizeWalletNews,
  type NewsRecord,
} from "./walletNews";

const SINCE = new Date("2026-12-09T12:00:00Z");
const BEFORE = new Date("2026-12-08T12:00:00Z");
const AFTER = new Date("2026-12-10T12:00:00Z");

const record = (overrides: Partial<NewsRecord>): NewsRecord => ({
  kind: "transaction",
  createdById: "marek",
  createdAt: AFTER,
  lastEditedById: null,
  lastEditedAt: null,
  ...overrides,
});

describe("summarizeWalletNews", () => {
  it("počítá přidané záznamy ostatních podle autora a druhu", () => {
    const [news] = summarizeWalletNews(
      [
        record({}),
        record({}),
        record({ kind: "deposit" }),
        record({ createdById: "olga" }),
      ],
      "olga",
      SINCE,
    );

    assert.deepEqual(news, {
      userId: "marek",
      added: { transaction: 2, deposit: 1 },
      edited: {},
    });
  });

  it("úprava staršího záznamu se počítá tomu, kdo ho upravil", () => {
    const [news] = summarizeWalletNews(
      [
        record({
          kind: "budget",
          createdById: "olga",
          createdAt: BEFORE,
          lastEditedById: "marek",
          lastEditedAt: AFTER,
        }),
      ],
      "olga",
      SINCE,
    );

    assert.deepEqual(news.edited, { budget: 1 });
    assert.deepEqual(news.added, {});
  });

  it("nový a hned upravený záznam se nepočítá dvakrát", () => {
    const news = summarizeWalletNews(
      [record({ lastEditedById: "nina", lastEditedAt: AFTER })],
      "olga",
      SINCE,
    );

    assert.equal(news.length, 1);
    assert.deepEqual(news[0].added, { transaction: 1 });
  });

  it("vlastní, staré a bezautorské změny se nepočítají", () => {
    assert.deepEqual(
      summarizeWalletNews(
        [
          record({ createdById: "olga" }),
          record({ createdAt: BEFORE }),
          record({ createdById: null }),
          record({
            createdAt: BEFORE,
            lastEditedById: "marek",
            lastEditedAt: BEFORE,
          }),
          record({
            createdAt: BEFORE,
            lastEditedById: "olga",
            lastEditedAt: AFTER,
          }),
        ],
        "olga",
        SINCE,
      ),
      [],
    );
  });
});

describe("describeMemberNews", () => {
  it("věta s českými tvary v pevném pořadí druhů", () => {
    assert.equal(
      describeMemberNews({
        userId: "marek",
        added: { deposit: 1, transaction: 5 },
        edited: { budget: 2, recurringPayment: 1 },
      }),
      "Přidáno: 5 transakcí, 1 vklad do spoření. Upraveno: 2 rozpočty, 1 pravidelná platba.",
    );
  });

  it("jen úpravy", () => {
    assert.equal(
      describeMemberNews({ userId: "marek", added: {}, edited: { goal: 3 } }),
      "Upraveno: 3 cíle spoření.",
    );
  });
});
