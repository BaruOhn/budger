// Sekce, které existují v každé peněžence.
const WALLET_SECTIONS = new Set([
  "historie",
  "transakce",
  "rozpocty",
  "sporeni",
  "asistent",
  "nastaveni",
]);

/*
 * Podstránky, které existují v každé peněžence. Detail (konkrétní
 * rozpočet, import nebo cíl) v jiné peněžence není, proto z něj otevřeme
 * jen jeho sekci.
 */
const SECTION_SUBPAGES: Record<string, ReadonlySet<string>> = {
  nastaveni: new Set(["kategorie", "stitky", "clenove"]),
  transakce: new Set(["pravidelne", "import"]),
  sporeni: new Set(["pravidelne"]),
};

/**
 * Vrátí adresu stejné stránky v jiné peněžence, aby uživatel po
 * přepnutí zůstal tam, kde byl. Vybraný měsíc (`?month=`) zůstává.
 */
export function getWalletSwitchHref(
  pathname: string,
  targetWalletId: string,
  month: string | null,
): string {
  // `pathname` má tvar `/<walletId>/<sekce>/<detail nebo záložka…>`.
  const [, , section = "", subpage = ""] = pathname.split("/");

  let path = `/${targetWalletId}`;

  if (WALLET_SECTIONS.has(section)) {
    path += `/${section}`;

    if (SECTION_SUBPAGES[section]?.has(subpage)) {
      path += `/${subpage}`;
    }
  }

  return month ? `${path}?month=${encodeURIComponent(month)}` : path;
}
