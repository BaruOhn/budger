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

export type ImportBankId = (typeof SUPPORTED_IMPORT_BANKS)[number]["id"];

/*
 * Parametr adresy s kategorií, podle které se má seznam transakcí
 * po otevření vyfiltrovat (proklik z karty Výdaje podle kategorií).
 */
export const TRANSACTIONS_CATEGORY_QUERY_PARAM = "category";

/*
 * Parametr adresy po potvrzení importu: Transakce podle něj nabídnou
 * nastavení počátečního zůstatku podle banky.
 */
export const IMPORT_CONFIRMED_QUERY_PARAM = "import";
export const IMPORT_CONFIRMED_QUERY_VALUE = "hotovo";

// Delší text patří spíš do názvu kategorie nebo štítku než do poznámky.
export const NOTE_MAX_LENGTH = 500;
