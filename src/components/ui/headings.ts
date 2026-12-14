/*
 * Úrovně nadpisů (rozhodnutí 19 – jednotné stavební prvky). Velikost
 * nadpisu se řídí jeho rolí, ne úrovní h1–h3 (tu určuje struktura
 * stránky). Výjimky: úvodní stránka (hero), přihlášení a obnova hesla,
 * jméno v kartě profilu a štítky karet Přehledu (malé verzálky).
 *
 * Na mobilu (pod `md`) jsou nadpisy stránky, sekce a karty menší –
 * na úzké obrazovce působily zbytečně velké (FE-1, 13. 12. 2026).
 * Stejně se zmenšují velké částky a řádky seznamů (15 px místo 16).
 */
export const HEADING = {
  /*
   * Nadpis stránky v `PageHeader` (jediný h1 na stránce). V kompaktním
   * fialovém pásu hlavičky 20 px, od tabletu 24 px (14. 12. 2026).
   */
  page: "text-xl font-black tracking-tight text-foreground md:text-2xl",

  // Prázdný stav s jezevcem a úvodní nadpisy asistenta.
  emptyState: "text-2xl font-black tracking-tight text-foreground",

  // Nadpis okna – hlavní formulář, dílčí pohled i potvrzení (24 px, MOD1b).
  modal: "text-2xl font-black tracking-tight text-foreground",

  // Nadpis sekce stránky a velké karty (Čerpání, Vývoj, Podle kategorií).
  section: "text-base font-black tracking-tight text-foreground md:text-xl",

  // Nadpis menší karty nebo dlaždice (Přehled, rozpočet, cíl).
  card: "text-base font-black tracking-tight text-foreground md:text-lg",

  // Skupina v seznamu (den, měsíc, skupina ikon, „Kategorie“ ve výběru).
  group: "text-sm font-extrabold text-foreground-muted",
} as const;
