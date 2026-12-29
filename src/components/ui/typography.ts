import { cn } from "@/lib/utils";

import { FOCUS_RING } from "./focus-ring";

/*
 * Styly písma pro texty v aplikaci. Tloušťky mají pevný význam: 900
 * nadpisy a velká čísla, 700 názvy a částky v řádcích, 600 souvislý text.
 *
 * Výjimkou je nadpis úvodní stránky a iniciály v avataru, jejichž
 * velikost určuje okno, resp. průměr kolečka.
 */
export const TEXT = {
  // Nejdůležitější číslo stránky (Bilance měsíce)
  display: "text-2xl font-black tracking-tight md:text-3xl",

  // Nadpis stránky, okna a prázdného stavu
  title: "text-xl font-black tracking-tight md:text-2xl",

  // Nadpis sekce nebo karty; vedlejší číslo karty (Příjmy)
  heading: "text-base font-black tracking-tight md:text-lg",

  // Název položky v hlavním seznamu stránky
  item: "text-[15px] font-bold md:text-base",

  // Název a částka v řádku karty, skupina v seznamu
  strong: "text-sm font-bold",

  // Souvislý text, vysvětlení a doplňující věta
  text: "text-sm font-semibold",

  // Hodnota pole formuláře a řádek volby v okně
  field: "text-base font-semibold",

  // Datum, procenta, legenda, drobný odkaz
  caption: "text-xs font-semibold text-foreground-muted",

  // Drobné tlačítko, odznak, štítek a nadpis bubliny v grafu
  captionStrong: "text-xs font-bold text-foreground-muted",

  // Štítek karty a popisek pole formuláře
  label: "text-xs font-bold uppercase tracking-widest text-foreground-muted",
} as const;

// Odkaz ve větě nebo pod formulářem, velikost písma přebírá z okolí.
export const TEXT_LINK_CLASS = cn(
  "text-primary transition-colors hover:text-primary-hover hover:underline",
  "focus-visible:rounded-small",
  FOCUS_RING.button,
);
