/*
 * Volbu Seznam / Mřížka ukládáme do cookie, 
 * aby se zachovala při přechodu mezi stránkami.
 */

export type ViewMode = "list" | "grid";

export type ViewModePage = "categories" | "tags";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function getViewModeCookieName(page: ViewModePage): string {
  return `budger-view-${page}`;
}

/** Převede hodnotu cookie na volbu; chybějící nebo neznámá znamená seznam. */
export function parseViewMode(cookieValue: string | undefined): ViewMode {
  return cookieValue === "grid" ? "grid" : "list";
}

/** Najde hodnotu cookie v řetězci `document.cookie` („a=1; b=2“). */
export function findCookieValue(
  cookies: string,
  name: string,
): string | undefined {
  return cookies
    .split("; ")
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

/** Uloží volbu do cookie. Voláme ji jen v prohlížeči. */
export function saveViewMode(page: ViewModePage, mode: ViewMode): void {
  document.cookie = `${getViewModeCookieName(page)}=${mode}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
}
