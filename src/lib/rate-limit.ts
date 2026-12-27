/*
 * Počítadla pokusů držíme jen v paměti procesu, bez databáze a další
 * závislosti. Aplikace běží jako jeden kontejner, takže to stačí (ve více
 * instancích by každá počítala zvlášť a bylo by potřeba sdílené úložiště).
 */

import { ActionError } from "@/lib/action-result";
import { pluralize } from "@/lib/formatters";

export interface RateLimitRule {
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;

  // 0, pokud je pokus povolen.
  retryAfterSeconds: number;
}

/*
 * Limit počítáme podle IP adresy (nepřihlášený návštěvník), e-mailu
 * (hádání hesla k jednomu účtu z více adres) nebo ID uživatele.
 */
export const RATE_LIMITS = {
  // Chrání jeden účet před hádáním hesla.
  loginPerEmail: { limit: 10, windowSeconds: 15 * 60 },

  // Chrání před zkoušením jednoho hesla na mnoha účtech.
  loginPerIp: { limit: 30, windowSeconds: 15 * 60 },

  // Hashování hesla je záměrně drahé a každý účet plní databázi.
  registerPerIp: { limit: 10, windowSeconds: 60 * 60 },

  // Každá žádost může odeslat e-mail.
  passwordResetPerIp: { limit: 5, windowSeconds: 15 * 60 },

  // Současné heslo ověřuje profil; bez limitu by šlo heslo hádat zevnitř účtu.
  passwordCheckPerUser: { limit: 10, windowSeconds: 15 * 60 },

  /*
   * Vytváření pozvánek plní databázi. U přijímání je limit pojistkou proti
   * zkoušení klíčů, i když je klíč náhodný.
   */
  walletInvitePerUser: { limit: 20, windowSeconds: 60 * 60 },
  walletInviteAcceptPerUser: { limit: 20, windowSeconds: 15 * 60 },

  // Každá otázka zatěžuje AI model, u placeného poskytovatele stojí peníze.
  assistantPerUser: { limit: 15, windowSeconds: 5 * 60 },
  assistantPerUserDaily: { limit: 150, windowSeconds: 24 * 60 * 60 },
} satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;

interface Counter {
  count: number;

  // Konec okna v ms.
  resetAt: number;
}

// Pojistka proti zaplnění paměti, např. zkoušením milionu různých e-mailů.
const MAX_COUNTERS = 50_000;

const CLEANUP_INTERVAL_MS = 60_000;

/**
 * Počítadlo s pevným oknem: první pokus okno otevře, další v něm sčítáme
 * a po jeho vypršení začínáme od nuly.
 *
 * Čas předáváme zvenku, aby testy nemusely čekat.
 */
export class RateLimiter {
  private readonly counters = new Map<string, Counter>();
  private lastCleanupAt = 0;

  constructor(private readonly now: () => number = Date.now) {}

  /**
   * Započítá jeden pokus.
   *
   * Odmítnutý pokus nezapočítáváme, aby opakované zkoušení během blokace
   * blokaci neprodlužovalo.
   */
  consume(key: string, rule: RateLimitRule): RateLimitResult {
    const now = this.now();
    this.cleanup(now);
    const counter = this.counters.get(key);

    if (!counter || counter.resetAt <= now) {
      // `Map` drží pořadí vložení; nové vložení posune klíč mezi nejnovější.
      this.counters.delete(key);

      this.counters.set(key, {
        count: 1,
        resetAt: now + rule.windowSeconds * 1000,
      });

      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (counter.count >= rule.limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((counter.resetAt - now) / 1000),
      };
    }

    counter.count += 1;

    return { allowed: true, retryAfterSeconds: 0 };
  }

  /** Vynuluje počítadlo, např. po úspěšném přihlášení. */
  reset(key: string): void {
    this.counters.delete(key);
  }

  private cleanup(now: number): void {
    const isFull = this.counters.size >= MAX_COUNTERS;

    if (!isFull && now - this.lastCleanupAt < CLEANUP_INTERVAL_MS) {
      return;
    }

    this.lastCleanupAt = now;

    for (const [key, counter] of this.counters) {
      if (counter.resetAt <= now) {
        this.counters.delete(key);
      }
    }

    // Když smazání prošlých počítadel nestačí, zahodíme nejstarší.
    for (const key of this.counters.keys()) {
      if (this.counters.size < MAX_COUNTERS) {
        break;
      }

      this.counters.delete(key);
    }
  }
}

/*
 * Vývojový server modul po každé změně načte znovu; bez uložení do
 * `globalThis` by se počítadla pokaždé vynulovala.
 */
const globalForRateLimiter = globalThis as unknown as {
  rateLimiter?: RateLimiter;
};

const rateLimiter = (globalForRateLimiter.rateLimiter ??= new RateLimiter());

function counterKey(name: RateLimitName, subject: string): string {
  return `${name}:${subject}`;
}

/**
 * Započítá pokus do limitu.
 *
 * @param subject IP adresa, e-mail nebo ID uživatele podle druhu limitu.
 */
export function consumeRateLimit(
  name: RateLimitName,
  subject: string,
): RateLimitResult {
  return rateLimiter.consume(counterKey(name, subject), RATE_LIMITS[name]);
}

/**
 * Započítá pokus do limitu a překročený limit ohlásí uživateli.
 *
 * @param subject jako u `consumeRateLimit`.
 * @throws {ActionError} s dobou čekání, když je limit vyčerpaný.
 */
export function enforceRateLimit(name: RateLimitName, subject: string): void {
  const { allowed, retryAfterSeconds } = consumeRateLimit(name, subject);

  if (!allowed) {
    throw new ActionError(rateLimitMessage(retryAfterSeconds));
  }
}

export function resetRateLimit(name: RateLimitName, subject: string): void {
  rateLimiter.reset(counterKey(name, subject));
}

/** Vrátí hlášku pro uživatele („Příliš mnoho pokusů. Zkus to znovu za 5 minut.“). */
export function rateLimitMessage(retryAfterSeconds: number): string {
  return `Příliš mnoho pokusů. Zkus to znovu za ${formatWait(retryAfterSeconds)}.`;
}

function formatWait(seconds: number): string {
  if (seconds < 60) {
    return "chvíli";
  }

  const minutes = Math.ceil(seconds / 60);

  if (minutes < 60) {
    return `${minutes} ${pluralize(minutes, "minutu", "minuty", "minut")}`;
  }

  const hours = Math.ceil(minutes / 60);

  return `${hours} ${pluralize(hours, "hodinu", "hodiny", "hodin")}`;
}

/**
 * Vrátí IP adresu klienta z hlavičky `X-Forwarded-For`.
 *
 * Bereme poslední položku, protože reverzní proxy připisuje adresu klienta
 * na konec a jen tu klient nemůže podvrhnout. Bez proxy může klient poslat
 * vlastní hlavičku a limit podle IP obejít (limity podle e-mailu
 * a uživatele na IP nezávisí).
 */
export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for") ?? "";

  const addresses = forwardedFor
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);

  return addresses.at(-1) ?? "unknown";
}
