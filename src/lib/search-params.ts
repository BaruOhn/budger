// Parametry adresy, jak je stránka dostane od Next.js. Opakovaný parametr je pole.
export type SearchParams = Record<string, string | string[] | undefined>;

/** Vrátí hodnotu parametru, u opakovaného první z nich. */
export function firstParam(value: SearchParams[string]): string | null {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}
