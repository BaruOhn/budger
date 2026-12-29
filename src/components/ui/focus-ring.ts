/*
 * Obrys prvku zaměřeného klávesnicí má v aplikaci dva vzhledy: tlačítko
 * jemný široký pás kolem sebe, pole, řádek a volba tenkou čáru uvnitř,
 * aby ji okolí neoříznulo. Výjimkou je štítek, jeho obrys kopíruje tvar
 * visačky.
 *
 * Myš obrys tlačítek a řádků kvůli `focus-visible` nevyvolá. Pole ho
 * ukazují i po kliknutí, aby bylo vidět, kam se píše.
 */
export const FOCUS_RING = {
  // Tlačítko a samostatný odkaz
  button:
    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-focus-ring/20",

  // Řádek, volba a hodnota, která otevírá výběr
  line: "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring/60",

  /*
   * Totéž na ploše v hlavní barvě. Čára je světlá, protože obrys má ve
   * světlém motivu barvu plochy, a odsazená od kraje, aby nesplynula
   * s pozadím stránky.
   */
  lineOnPrimary:
    "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary-foreground/70",

  // Odkaz roztažený vrstvou `after:` přes celou kartu nebo řádek
  stretched:
    "focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus-ring/60",

  // Pole formuláře
  field: "focus:ring-2 focus:ring-inset focus:ring-focus-ring/60",

  // Plocha, která obrys přebírá od pole uvnitř (částka s „Kč“)
  fieldWithin:
    "focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus-ring/60",
} as const;
