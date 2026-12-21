import assert from "node:assert/strict";
import test from "node:test";

import { getWalletSwitchHref } from "./wallet-switch";

test("přepnutí peněženky zachová sekci i vybraný měsíc", () => {
  assert.equal(
    getWalletSwitchHref("/w1/transakce", "w2", "2026-10"),
    "/w2/transakce?month=2026-10",
  );

  assert.equal(getWalletSwitchHref("/w1", "w2", null), "/w2");
});

test("z detailu rozpočtu nebo importu vede přepnutí na jeho sekci", () => {
  assert.equal(
    getWalletSwitchHref("/w1/rozpocty/budget-1", "w2", null),
    "/w2/rozpocty",
  );

  assert.equal(
    getWalletSwitchHref("/w1/transakce/import/import-1", "w2", null),
    "/w2/transakce/import",
  );

  assert.equal(
    getWalletSwitchHref("/w1/transakce/pravidelne", "w2", "2026-10"),
    "/w2/transakce/pravidelne?month=2026-10",
  );
});

test("záložka nastavení zůstane otevřená", () => {
  assert.equal(
    getWalletSwitchHref("/w1/nastaveni/kategorie", "w2", null),
    "/w2/nastaveni/kategorie",
  );

  assert.equal(
    getWalletSwitchHref("/w1/nastaveni", "w2", null),
    "/w2/nastaveni",
  );
});

test("neznámá cesta vede na Přehled", () => {
  assert.equal(getWalletSwitchHref("/w1/neco", "w2", null), "/w2");
});

test("záložka Pravidelné vklady zůstane otevřená, detail cíle ne", () => {
  assert.equal(
    getWalletSwitchHref("/w1/sporeni/pravidelne", "w2", null),
    "/w2/sporeni/pravidelne",
  );

  assert.equal(
    getWalletSwitchHref("/w1/sporeni/goal-1", "w2", null),
    "/w2/sporeni",
  );
});

test("záložka Členové i Historie zůstanou otevřené", () => {
  assert.equal(
    getWalletSwitchHref("/w1/nastaveni/clenove", "w2", null),
    "/w2/nastaveni/clenove",
  );

  assert.equal(
    getWalletSwitchHref("/w1/historie", "w2", "2026-10"),
    "/w2/historie?month=2026-10",
  );
});
