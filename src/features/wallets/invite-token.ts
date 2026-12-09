import { createHash, randomBytes, timingSafeEqual } from "crypto";

import qrcode from "qrcode-generator";

/*
 * Pozvánka do peněženky (NEW-8 S3, rozhodnutí 31): jednorázová, platná
 * 24 hodin, nejvýš 5 lidí v peněžence. Odkaz nese veřejné `id`
 * pozvánky a tajný klíč; v databázi je jen SHA-256 hash klíče (jako
 * u obnovy hesla), takže ani únik databáze pozvánku nezneužije.
 * Čisté funkce bez databáze, testovatelné.
 */

export const INVITE_TTL_HOURS = 24;

// Vlastník + 4 členové (rozhodnutí 31).
export const MAX_WALLET_MEMBERS = 5;

const KEY_BYTES = 32;

export function hashInviteKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

// Nový tajný klíč (base64url – bez znaků, které by se v odkazu kódovaly).
export function createInviteKey(): { key: string; keyHash: string } {
  const key = randomBytes(KEY_BYTES).toString("base64url");

  return { key, keyHash: hashInviteKey(key) };
}

/**
 * Porovná klíč z odkazu s uloženým hashem v konstantním čase (útočník
 * z doby odpovědi nepozná, kolik znaků uhodl).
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

// Hlášky pro neplatnou pozvánku – stejné na stránce pozvánky i v akci.
export const INVITE_STATUS_MESSAGES: Record<
  Exclude<InviteStatus, "valid">,
  string
> = {
  invalid: "Pozvánka neexistuje nebo odkaz není celý.",
  expired: "Platnost pozvánky vypršela. Požádej o novou.",
  used: "Pozvánka už byla použita. Každá platí jen pro jednoho člověka.",
};

/**
 * Stav pozvánky z odkazu. Neexistující pozvánka a špatný klíč vrací
 * shodně „invalid“ – z odpovědi nejde poznat, zda pozvánka s daným ID
 * existuje. O vypršení a použití se dozví jen ten, kdo má správný klíč.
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

// Odkaz pozvánky; AUTH_URL je veřejná adresa aplikace (jako u e-mailů).
export function buildInviteUrl(
  inviteId: string,
  key: string,
  baseUrl = process.env.AUTH_URL ?? "http://localhost:3000",
): string {
  const url = new URL(`/pozvanka/${encodeURIComponent(inviteId)}`, baseUrl);

  url.searchParams.set("k", key);

  return url.toString();
}

/**
 * QR kód odkazu jako jedna SVG cesta (`d`) v mřížce `size × size`.
 * Kreslí ho React (`<path>`), ne vložené SVG z knihovny – žádné
 * `dangerouslySetInnerHTML`. Oprava chyb úrovně M snese i lehce
 * rozmazanou fotku z telefonu.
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
