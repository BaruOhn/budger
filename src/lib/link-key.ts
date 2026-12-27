import { createHash, randomBytes, timingSafeEqual } from "crypto";

/*
 * Tajný klíč jednorázového odkazu (obnova hesla, pozvánka do peněženky).
 * V databázi je jen jeho hash, takže z uniklé databáze odkaz sestavit nejde.
 */

const KEY_BYTES = 32;

function hashLinkKey(key: string): Buffer {
  return createHash("sha256").update(key).digest();
}

/** Vytvoří náhodný klíč do odkazu a jeho hash k uložení. */
export function createLinkKey(): { key: string; keyHash: string } {
  const key = randomBytes(KEY_BYTES).toString("base64url");

  return { key, keyHash: hashLinkKey(key).toString("hex") };
}

/**
 * Ověří klíč z odkazu proti uloženému hashi.
 *
 * Porovnáváme v konstantním čase, aby útočník z doby odpovědi nepoznal,
 * jak velkou část uhodl.
 */
export function isLinkKeyValid(storedHash: string, key: unknown): boolean {
  if (typeof key !== "string" || !key) {
    return false;
  }

  const stored = Buffer.from(storedHash, "hex");
  const given = hashLinkKey(key);

  return stored.length === given.length && timingSafeEqual(stored, given);
}
