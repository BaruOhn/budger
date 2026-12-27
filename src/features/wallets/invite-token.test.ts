import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createLinkKey } from "@/lib/link-key";

import { buildInviteUrl, buildQrPath, getInviteStatus } from "./invite-token";

const NOW = new Date("2026-12-09T12:00:00Z");
const LATER = new Date("2026-12-10T12:00:00Z");

describe("getInviteStatus", () => {
  const { key, keyHash } = createLinkKey();
  const invite = { keyHash, expiresAt: LATER, usedAt: null };

  it("platná pozvánka se správným klíčem", () => {
    assert.equal(getInviteStatus(invite, key, NOW), "valid");
  });

  it("neexistující i se špatným klíčem shodně neplatná", () => {
    assert.equal(getInviteStatus(null, key, NOW), "invalid");
    assert.equal(getInviteStatus(invite, "spatny", NOW), "invalid");
  });

  it("špatný klíč neprozradí, že pozvánka vypršela nebo je použitá", () => {
    assert.equal(
      getInviteStatus({ ...invite, usedAt: NOW }, "spatny", NOW),
      "invalid",
    );
  });

  it("použitá a vypršelá", () => {
    assert.equal(getInviteStatus({ ...invite, usedAt: NOW }, key, NOW), "used");
    assert.equal(getInviteStatus(invite, key, LATER), "expired");
  });
});

describe("odkaz a QR kód", () => {
  it("odkaz vede na stránku pozvánky s klíčem v parametru", () => {
    assert.equal(
      buildInviteUrl("inv1", "abc_-", "https://budger.example.test"),
      "https://budger.example.test/pozvanka/inv1?k=abc_-",
    );
  });

  it("QR kód je čtvercová mřížka s tmavými moduly", () => {
    const { size, d } = buildQrPath(
      buildInviteUrl("inv1", createLinkKey().key, "https://example.test"),
    );

    assert.ok(size >= 21 && (size - 17) % 4 === 0, `size ${size}`);
    assert.match(d, /^(M\d+ \d+h1v1h-1z)+$/);
  });
});
