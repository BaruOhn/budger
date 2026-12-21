/*
 * Parametr držíme v obyčejném modulu, ne v klientském hooku
 * `useOpenFromUrl`, protože serverový kód by z modulu „use client“
 * nedostal řetězec, ale klientskou referenci.
 */
export const EDIT_QUERY_PARAM = "upravit";

/**
 * Vrátí adresu stránky, která po načtení otevře úpravu záznamu.
 *
 * @param params Další parametry adresy, např. `{ month: "2026-12" }`, aby
 *   se stránka otevřela v měsíci, kam záznam patří.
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
