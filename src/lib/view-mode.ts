/*
 * Zobrazení Seznam / Mřížka v Nastavení peněženky. Volba se pamatuje
 * pro každou stránku zvlášť a ukládá se do cookie jako stav sidebaru:
 * cookie dostane i server, takže stránka se po načtení nepřeskládá.
 */

export type ViewMode = "list" | "grid";

// Stránky, které si volbu pamatují.
export type ViewModePage = "categories" | "tags";

// Rok – volba platí, dokud ji uživatel nezmění.
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function getViewModeCookieName(page: ViewModePage): string {
  return `budger-view-${page}`;
}

/** Hodnota z cookie; chybějící nebo neznámá je výchozí seznam. */
export function parseViewMode(cookieValue: string | undefined): ViewMode {
  return cookieValue === "grid" ? "grid" : "list";
}

/** Hodnota cookie z textu `document.cookie` („a=1; b=2“). */
export function findCookieValue(
  cookies: string,
  name: string,
): string | undefined {
  return cookies
    .split("; ")
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

/** Uloží volbu do cookie (volá se v prohlížeči). */
export function saveViewMode(page: ViewModePage, mode: ViewMode): void {
  document.cookie = `${getViewModeCookieName(page)}=${mode}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
}
