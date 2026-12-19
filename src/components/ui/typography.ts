/*
 * Styly písma celé aplikace (designový systém, 19. 12. 2026).
 *
 * Styl se vybírá podle role textu, ne podle toho, jak má vypadat.
 * Je jich záměrně jen osm; nový se přidává, jen když žádný neodpovídá
 * roli. Nunito má tři tloušťky s pevným významem:
 *
 * - 900 (`font-black`)    – nadpisy a velká čísla,
 * - 700 (`font-bold`)     – názvy a částky v řádcích, štítky,
 * - 600 (`font-semibold`) – souvislý text a popisky. Tenčí se
 *   nepoužívá: aplikace by ztratila hravý ráz.
 *
 * Styl určuje velikost a tloušťku. Barva se přidává zvlášť podle
 * významu (příjem, spoření, problém, tlumený text) přes `cn()`, kde
 * pozdější třída přebije výchozí barvu stylu.
 *
 * Velké texty jsou na mobilu (pod `md`) o stupeň menší (FE-1).
 *
 * Výjimka: hlavní nadpis úvodní stránky (hero), který se plynule
 * přizpůsobuje velikosti okna.
 */
export const TEXT = {
  // Nejdůležitější číslo stránky (Bilance měsíce). 24 → 30 px.
  display: "text-2xl font-black tracking-tight text-foreground md:text-3xl",

  // Nadpis stránky, okna a prázdného stavu; hlavní číslo karty. 20 → 24 px.
  title: "text-xl font-black tracking-tight text-foreground md:text-2xl",

  // Nadpis sekce nebo karty; vedlejší číslo karty (Příjmy). 16 → 18 px.
  heading: "text-base font-black tracking-tight text-foreground md:text-lg",

  // Název položky v hlavním seznamu stránky. 15 → 16 px.
  item: "text-[15px] font-bold text-foreground md:text-base",

  // Název a částka v řádku karty, skupina v seznamu, odkaz. 14 px.
  strong: "text-sm font-bold text-foreground",

  // Souvislý text, vysvětlení a doplňující věta. 14 px.
  text: "text-sm font-semibold text-foreground",

  // Drobný popisek: datum, procenta, legenda, drobný odkaz. 12 px.
  caption: "text-xs font-semibold text-foreground-muted",

  // Štítek karty Přehledu malými verzálkami. 12 px.
  label: "text-xs font-bold uppercase tracking-widest text-foreground-muted",
} as const;
