/*
 * Stav sidebaru (rozbalený / sbalený) se ukládá do cookie, ne do
 * localStorage: cookie dostane i server, takže stránku rovnou
 * vykreslí ve správné šířce a sidebar po načtení neposkočí.
 */

export const SIDEBAR_COOKIE_NAME = "budger-sidebar";

export const SIDEBAR_COLLAPSED_VALUE = "collapsed";

// Rok – volba platí, dokud ji uživatel nezmění.
const SIDEBAR_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function isSidebarCollapsed(cookieValue: string | undefined): boolean {
  return cookieValue === SIDEBAR_COLLAPSED_VALUE;
}

/**
 * Uloží stav sidebaru do cookie (volá se v prohlížeči).
 */
export function saveSidebarCollapsed(collapsed: boolean): void {
  const value = collapsed ? SIDEBAR_COLLAPSED_VALUE : "expanded";

  document.cookie = `${SIDEBAR_COOKIE_NAME}=${value}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
}
