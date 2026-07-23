// src/features/transactions/constants.ts
export function getTransactionActions(walletId: string) {
  return [
    {
      id: "manual",
      label: "Přidat transakci",
      icon: "edit",
    },
    {
      id: "import",
      label: "Nahrát soubor",
      icon: "upload",
      href: `/${walletId}/import`,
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
