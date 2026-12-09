/*
 * Omezení počtu požadavků (rate limiting).
 *
 * Počítadla žijí jen v paměti procesu, bez další závislosti a bez
 * databáze. Aplikace běží jako jeden kontejner, takže to stačí; po
 * restartu se počítadla vynulují. Při běhu ve více instancích by každá
 * počítala zvlášť a bylo by potřeba sdílené úložiště.
 *
 * Soubor neimportuje nic z Next.js ani Prismy, aby šel testovat samostatně.
 */

import { pluralize } from "@/lib/formatters";

export interface RateLimitRule {
  // Kolik pokusů je v jednom okně povoleno.
  limit: number;

  // Délka okna v sekundách.
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;

  // Za kolik sekund okno skončí (0, pokud je pokus povolen).
  retryAfterSeconds: number;
}

/*
 * Přehled všech limitů na jednom místě.
 *
 * Klíčem je buď IP adresa (nepřihlášený návštěvník), e-mail (hádání
 * hesla k jednomu účtu z více adres), nebo ID přihlášeného uživatele.
 */
export const RATE_LIMITS = {
  // Přihlášení: chrání jeden účet před hádáním hesla.
  loginPerEmail: { limit: 10, windowSeconds: 15 * 60 },

  // Přihlášení: chrání před zkoušením jednoho hesla na mnoha účtech.
  loginPerIp: { limit: 30, windowSeconds: 15 * 60 },

  // Registrace: hashování hesla je záměrně drahé a účty plní databázi.
  registerPerIp: { limit: 10, windowSeconds: 60 * 60 },

  // Žádost o obnovu hesla: každá může odeslat e-mail.
  passwordResetPerIp: { limit: 5, windowSeconds: 15 * 60 },

  // Ověření současného hesla v profilu (změna e-mailu, hesla, smazání účtu).
  passwordCheckPerUser: { limit: 10, windowSeconds: 15 * 60 },

  // Pozvánky do peněženky (NEW-8): vytváření plní databázi, přijímání
  // brání zkoušení klíčů (klíč je náhodný, limit je pojistka navíc).
  walletInvitePerUser: { limit: 20, windowSeconds: 60 * 60 },
  walletInviteAcceptPerUser: { limit: 20, windowSeconds: 15 * 60 },

  // Asistent: každá otázka zatěžuje (nebo platí) AI model.
  assistantPerUser: { limit: 15, windowSeconds: 5 * 60 },
  assistantPerUserDaily: { limit: 150, windowSeconds: 24 * 60 * 60 },
} satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;

interface Counter {
  count: number;

  // Čas (ms), kdy okno skončí a počítadlo přestane platit.
  resetAt: number;
}

// Pojistka proti zaplnění paměti (např. zkoušením milionu různých e-mailů).
const MAX_COUNTERS = 50_000;

const CLEANUP_INTERVAL_MS = 60_000;

/**
 * Počítadlo s pevným oknem: první pokus otevře okno, další pokusy se
 * v něm sčítají a po vypršení okna se začíná od nuly.
 *
 * Čas se předává zvenku, aby testy nemusely čekat.
 */
export class RateLimiter {
  private readonly counters = new Map<string, Counter>();

  private lastCleanupAt = 0;

  constructor(private readonly now: () => number = Date.now) {}

  /**
   * Započítá jeden pokus. Odmítnutý pokus se nezapočítává, takže
   * opakované zkoušení během blokace ji neprodlužuje.
   */
  consume(key: string, rule: RateLimitRule): RateLimitResult {
    const now = this.now();

    this.cleanup(now);

    const counter = this.counters.get(key);

    if (!counter || counter.resetAt <= now) {
      // Smazání a nové vložení posune klíč na konec (pořadí vložení).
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

  /**
   * Vynuluje počítadlo, např. po úspěšném přihlášení.
   */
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

    // Když nestačí smazat prošlá počítadla, zahodí se nejstarší.
    for (const key of this.counters.keys()) {
      if (this.counters.size < MAX_COUNTERS) {
        break;
      }

      this.counters.delete(key);
    }
  }
}

/*
 * Jedna sdílená instance pro celý proces. V globalThis je proto, aby ji
 * vývojový server při každém přenačtení modulu nevytvářel znovu
 * (stejný postup jako u Prisma klienta).
 */
const globalForRateLimiter = globalThis as unknown as {
  rateLimiter?: RateLimiter;
};

const rateLimiter = (globalForRateLimiter.rateLimiter ??= new RateLimiter());

function counterKey(name: RateLimitName, subject: string): string {
  return `${name}:${subject}`;
}

/**
 * Započítá pokus do limitu `name` pro daný subjekt (IP adresu, e-mail
 * nebo ID uživatele).
 */
export function consumeRateLimit(
  name: RateLimitName,
  subject: string,
): RateLimitResult {
  return rateLimiter.consume(counterKey(name, subject), RATE_LIMITS[name]);
}

export function resetRateLimit(name: RateLimitName, subject: string): void {
  rateLimiter.reset(counterKey(name, subject));
}

/**
 * Text pro uživatele, např. „Příliš mnoho pokusů. Zkus to znovu za 5 minut.“
 */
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
 * Vrátí IP adresu klienta z hlavičky X-Forwarded-For.
 *
 * Next.js do hlavičky doplní adresu spojení, pokud v požadavku chybí.
 * Reverzní proxy připisuje adresu klienta na konec seznamu, proto se
 * bere poslední položka: tu jedinou nemůže klient za proxy podvrhnout.
 *
 * Bez proxy před aplikací může klient poslat hlavičku vlastní a limit
 * podle IP tím obejít. Limity podle e-mailu a podle uživatele na IP
 * adrese nezávisí.
 */
export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for") ?? "";

  const addresses = forwardedFor
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);

  return addresses.at(-1) ?? "unknown";
}
