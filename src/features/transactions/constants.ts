export const TRANSACTION_ACTIONS = [
  { id: "manual", label: "Přidat transakci", icon: "edit" },
  { id: "import", label: "Nahrát soubor", icon: "upload", href: "/import" },
] as const;

export const SUPPORTED_BANKS = [
  { id: "airbank", name: "Air Bank" },
  { id: "csob", name: "ČSOB" },
  { id: "kb", name: "Komerční banka" },
  { id: "rb", name: "Raiffeisenbank" },
  { id: "csas", name: "Česká spořitelna" },
  { id: "moneta", name: "Moneta Money Bank" },
  { id: "fio", name: "Fio banka" },
  { id: "universal", name: "Univerzální CSV" },
] as const;

export type BankId = typeof SUPPORTED_BANKS[number]["id"];