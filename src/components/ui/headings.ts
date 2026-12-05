/*
 * Úrovně nadpisů (rozhodnutí 19 – jednotné stavební prvky). Velikost
 * nadpisu se řídí jeho rolí, ne úrovní h1–h3 (tu určuje struktura
 * stránky). Výjimky: úvodní stránka (hero), přihlášení a obnova hesla,
 * jméno v kartě profilu a štítky karet Přehledu (malé verzálky).
 */
export const HEADING = {
  // Nadpis stránky v `PageHeader` (jediný h1 na stránce).
  page: "text-3xl font-black tracking-tight text-foreground md:text-4xl",

  // Prázdný stav s jezevcem a úvodní nadpisy asistenta.
  emptyState: "text-2xl font-black tracking-tight text-foreground",

  // Nadpis okna – hlavní formulář, dílčí pohled i potvrzení (24 px, MOD1b).
  modal: "text-2xl font-black tracking-tight text-foreground",

  // Nadpis sekce stránky a velké karty (Čerpání, Vývoj, Podle kategorií).
  section: "text-lg font-black tracking-tight text-foreground md:text-xl",

  // Nadpis menší karty nebo dlaždice (Přehled, rozpočet, cíl).
  card: "text-lg font-black tracking-tight text-foreground",

  // Skupina v seznamu (den, měsíc, skupina ikon, „Kategorie“ ve výběru).
  group: "text-sm font-extrabold text-foreground-muted",
} as const;
