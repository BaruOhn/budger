import { createHash, randomBytes, timingSafeEqual } from "crypto";
import qrcode from "qrcode-generator";

export const INVITE_TTL_HOURS = 24;

// Včetně vlastníka.
export const MAX_WALLET_MEMBERS = 5;

const KEY_BYTES = 32;

export function hashInviteKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function createInviteKey(): { key: string; keyHash: string } {
  const key = randomBytes(KEY_BYTES).toString("base64url");

  return { key, keyHash: hashInviteKey(key) };
}

/**
 * Ověří klíč z odkazu proti uloženému hashi.
 *
 * Porovnáváme v konstantním čase, aby útočník z doby odpovědi nepoznal,
 * jak velkou část uhodl.
 */
export function isInviteKeyValid(storedHash: string, key: unknown): boolean {
  if (typeof key !== "string" || !key) {
    return false;
  }

  const stored = Buffer.from(storedHash, "hex");
  const given = Buffer.from(hashInviteKey(key), "hex");

  return stored.length === given.length && timingSafeEqual(stored, given);
}

export type InviteStatus = "valid" | "invalid" | "expired" | "used";

// Stejné hlášky ukazuje stránka pozvánky i akce přijetí.
export const INVITE_STATUS_MESSAGES: Record<
  Exclude<InviteStatus, "valid">,
  string
> = {
  invalid: "Pozvánka neexistuje nebo odkaz není celý.",
  expired: "Platnost pozvánky vypršela. Požádej o novou.",
  used: "Pozvánka už byla použita. Každá platí jen pro jednoho člověka.",
};

/**
 * Vrátí stav pozvánky z odkazu.
 *
 * Neexistující pozvánka a špatný klíč dávají shodně „invalid“, aby z
 * odpovědi nešlo poznat, zda pozvánka s daným ID existuje. O vypršení
 * a použití se dozví jen ten, kdo má správný klíč.
 */
export function getInviteStatus(
  invite: { keyHash: string; expiresAt: Date; usedAt: Date | null } | null,
  key: unknown,
  now: Date,
): InviteStatus {
  if (!invite || !isInviteKeyValid(invite.keyHash, key)) {
    return "invalid";
  }

  if (invite.usedAt) {
    return "used";
  }

  return invite.expiresAt <= now ? "expired" : "valid";
}

// `AUTH_URL` je veřejná adresa aplikace, stejně jako u e-mailů.
export function buildInviteUrl(
  inviteId: string,
  key: string,
  baseUrl = process.env.AUTH_URL || "http://localhost:3000",
): string {
  const url = new URL(`/pozvanka/${encodeURIComponent(inviteId)}`, baseUrl);

  url.searchParams.set("k", key);

  return url.toString();
}

/**
 * Vrátí QR kód odkazu jako jednu SVG cestu (`d`) v mřížce `size × size`.
 *
 * Cestu kreslí React, takže nepotřebujeme vkládat SVG z knihovny. 
 * Oprava chyb úrovně M snese i lehce rozmazanou fotku z telefonu.
 */
export function buildQrPath(text: string): { size: number; d: string } {
  const qr = qrcode(0, "M");

  qr.addData(text);
  qr.make();

  const size = qr.getModuleCount();
  const squares: string[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) {
        squares.push(`M${col} ${row}h1v1h-1z`);
      }
    }
  }

  return { size, d: squares.join("") };
}
