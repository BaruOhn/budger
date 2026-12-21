/**
 * Převede text na malá písmena bez diakritiky, aby „jidlo“ našlo „Jídlo“.
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("cs");
}

/**
 * Ověří, zda text obsahuje všechna slova hledání, bez ohledu na velikost
 * písmen a diakritiku.
 *
 * Text i dotaz nejdřív rozložíme (NFD): stejné písmeno může být zapsané
 * jako jeden znak („í“), nebo jako písmeno a samostatná čárka (typicky
 * v exportech z bank). Bez rozložení by se „Spořící“ nenašlo.
 */
export function matchesSearchText(text: string, query: string): boolean {
  // Mezery v čísle („1 250“) ignorujeme, ostatní slova hledáme zvlášť.
  const tokens = normalizeSearchText(query)
    .replace(/(\d)\s+(?=\d)/g, "$1")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) {
    return true;
  }

  const normalizedText = normalizeSearchText(text);

  return tokens.every((token) => normalizedText.includes(token));
}
