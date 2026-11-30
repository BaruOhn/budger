/*
 * Sekce peněženky, které jdou otevřít i v jiné peněžence. Detail
 * (konkrétní rozpočet, import) v jiné peněžence neexistuje, proto
 * se při přepnutí otevře jen jeho sekce.
 */
// Záložky Nastavení peněženky, které existují v každé peněžence.
const SETTINGS_TABS = new Set(["kategorie", "stitky", "prehled"]);

const WALLET_SECTIONS = new Set([
  "transakce",
  "rozpocty",
  "sporeni",
  "asistent",
  "nastaveni",
  "pravidelne",
  "import",
]);

/**
 * Adresa stejné stránky v jiné peněžence (rozhodnutí 16: při přepnutí
 * peněženky uživatel zůstane na stejné stránce). Vybraný měsíc
 * (`?month=`) zůstává.
 */
export function getWalletSwitchHref(
  pathname: string,
  targetWalletId: string,
  month: string | null,
): string {
  // pathname = /<walletId>/<sekce>/<detail nebo záložka…>
  const [, , section = "", subpage = ""] = pathname.split("/");

  let path = WALLET_SECTIONS.has(section)
    ? `/${targetWalletId}/${section}`
    : `/${targetWalletId}`;

  // Záložka nastavení zůstane otevřená i v jiné peněžence.
  if (section === "nastaveni" && SETTINGS_TABS.has(subpage)) {
    path += `/${subpage}`;
  }

  return month ? `${path}?month=${encodeURIComponent(month)}` : path;
}
