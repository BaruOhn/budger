/*
 * Sekce peněženky, které jdou otevřít i v jiné peněžence. Detail
 * (konkrétní rozpočet, import) v jiné peněžence neexistuje, proto
 * se při přepnutí otevře jen jeho sekce.
 */
const WALLET_SECTIONS = new Set([
  "transakce",
  "rozpocty",
  "sporeni",
  "asistent",
  "kategorie",
  "stitky",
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
  // pathname = /<walletId>/<sekce>/<detail…>
  const section = pathname.split("/")[2] ?? "";

  const path = WALLET_SECTIONS.has(section)
    ? `/${targetWalletId}/${section}`
    : `/${targetWalletId}`;

  return month ? `${path}?month=${encodeURIComponent(month)}` : path;
}
