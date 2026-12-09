/*
 * Odkaz přímo na úpravu záznamu (NEW-8 S5 B): `?upravit=<id>` otevře na
 * stránce se seznamem okno úpravy (`useOpenFromUrl`). V obyčejném
 * modulu, ne v klientském hooku – serverový kód (karta novinek) by
 * z modulu „use client“ nedostal řetězec, ale klientskou referenci.
 */
export const EDIT_QUERY_PARAM = "upravit";

/**
 * Adresa stránky s parametrem úpravy, např. Transakce ve správném
 * měsíci: `editHref("/w1/transakce", "t1", { month: "2026-12" })`.
 */
export function editHref(
  path: string,
  recordId: string,
  params: Record<string, string> = {},
): string {
  const search = new URLSearchParams({
    ...params,
    [EDIT_QUERY_PARAM]: recordId,
  });

  return `${path}?${search.toString()}`;
}
