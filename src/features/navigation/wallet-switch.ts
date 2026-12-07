/*
 * Sekce peněženky, které jdou otevřít i v jiné peněžence. Detail
 * (konkrétní rozpočet, import) v jiné peněžence neexistuje, proto
 * se při přepnutí otevře jen jeho sekce.
 */
/*
 * Podstránky, které existují v každé peněžence: záložky Nastavení
 * a Transakcí, nahrání výpisu (kontrola konkrétního importu ne)
 * a pravidelné vklady na Spoření (detail cíle ne).
 */
const SECTION_SUBPAGES: Record<string, ReadonlySet<string>> = {
  nastaveni: new Set(["kategorie", "stitky"]),
  transakce: new Set(["pravidelne", "import"]),
  sporeni: new Set(["pravidelne"]),
};

const WALLET_SECTIONS = new Set([
  "transakce",
  "rozpocty",
  "sporeni",
  "asistent",
  "nastaveni",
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

  // Záložka (nastavení, pravidelné platby…) zůstane otevřená.
  if (WALLET_SECTIONS.has(section) && SECTION_SUBPAGES[section]?.has(subpage)) {
    path += `/${subpage}`;
  }

  return month ? `${path}?month=${encodeURIComponent(month)}` : path;
}
