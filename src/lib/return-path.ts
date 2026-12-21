/*
 * Návratová adresa po přihlášení přichází v URL (`?next=`), takže ji může
 * kdokoli podvrhnout. Povolujeme proto jen stránku pozvánky ve tvaru,
 * který aplikace sama vytváří (jinak by šlo uživatele přesměrovat na
 * cizí web).
 */

export const RETURN_PATH_PARAM = "next";

const INVITE_PATH = /^\/pozvanka\/[A-Za-z0-9_-]+(\?k=[A-Za-z0-9_-]+)?$/;

/** Vrátí návratovou adresu, pokud je to stránka pozvánky, jinak `null`. */
export function parseReturnPath(value: unknown): string | null {
  return typeof value === "string" && INVITE_PATH.test(value) ? value : null;
}

export function isInvitePath(pathname: string): boolean {
  return pathname.startsWith("/pozvanka/");
}

/**
 * Vrátí cestu pozvánky z odkazu, který uživatel vložil do okna Nová
 * peněženka.
 *
 * Přijme celý odkaz i s jinou adresou aplikace (zkopírovaný z telefonu)
 * i samotnou cestu. Pustíme ale jen stránku pozvánky, aby vložený text
 * nemohl otevřít nic jiného.
 */
export function parseInviteLink(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  try {
    const url = new URL(trimmed, "http://budger.invalid");

    return parseReturnPath(`${url.pathname}${url.search}`);
  } catch {
    return null;
  }
}
