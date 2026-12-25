export function getTransactionActions(walletId: string) {
  return [
    { id: "manual", label: "Přidat transakci", icon: "edit" },
    {
      id: "import",
      label: "Nahrát soubor",
      icon: "upload",
      href: `/${walletId}/transakce/import`,
    },
  ] as const;
}

export const SUPPORTED_IMPORT_BANKS = [
  { id: "airbank", name: "Air Bank" },
  { id: "csas", name: "Česká spořitelna" },
  { id: "csob", name: "ČSOB" },
  { id: "universal", name: "Univerzální CSV" },
] as const;

export const PAGE_SIZE = 25;

// Roční výpis z banky má obvykle stovky kB, větší soubor odmítneme už v prohlížeči.
export const MAX_IMPORT_FILE_MB = 4;

// Limit chrání server před obřím požadavkem, roční výpis má obvykle stovky řádků.
export const MAX_IMPORT_ROWS = 5000;

export type ImportBankId = (typeof SUPPORTED_IMPORT_BANKS)[number]["id"];

// Karta Výdaje podle kategorií přes něj otevře Transakce s jednou kategorií.
export const TRANSACTIONS_CATEGORY_QUERY_PARAM = "category";

/*
 * Parametr adresy po potvrzení importu: Transakce podle něj nabídnou
 * nastavení počátečního zůstatku podle banky.
 */
export const IMPORT_CONFIRMED_QUERY_PARAM = "import";
export const IMPORT_CONFIRMED_QUERY_VALUE = "hotovo";

// Delší text patří spíš do názvu kategorie nebo štítku než do poznámky.
export const NOTE_MAX_LENGTH = 500;
