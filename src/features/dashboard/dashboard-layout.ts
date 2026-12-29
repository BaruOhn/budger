// Mezera mezi kartami pod sebou v px, stejná jako `gap-x-6` mezi sloupci.
export const CARD_GAP = 24;

/*
 * Skutečnou výšku karet server nezná, změří ji až `DashboardMasonry`
 * v prohlížeči. Odhad v pixelech podle počtu řádků potřebujeme jen pro
 * první vykreslení, aby mozaika do změření nebyla rozházená.
 */

// Vnitřní odsazení karty nahoře a dole (`p-6`) a nadpis karty.
const CARD_FRAME = 48 + 40;

// Řádek seznamu: ikona 32–36 px a mezera mezi řádky.
const LIST_ROW = 56;

export const CARD_HEIGHT = {
  // Řádek „Ve spoření“ karta má, jen když peněženka něco spoří.
  monthSummary: (hasSavings: boolean) =>
    CARD_FRAME + 232 + (hasSavings ? 30 : 0),

  // Legenda a graf v nejmenší výšce (`min-h-58.5`).
  trend: CARD_FRAME + 30 + 234,

  // Karta bez dat, např. zatím nevytvořený rozpočet: věta a odkaz.
  empty: CARD_FRAME + 60,

  savingsGoal: CARD_FRAME + 110,

  expenseCategories: (rows: number) => CARD_FRAME + 16 + rows * LIST_ROW,

  // Částka, lišta a popisek, pod čarou kategorie.
  budget: (categories: number) =>
    CARD_FRAME + 110 + (categories > 0 ? 44 + categories * LIST_ROW : 0),

  // Řádky, případně „a další…“, a součty pod čarou.
  upcoming: (rows: number, hasMore: boolean) =>
    CARD_FRAME + 16 + rows * 48 + (hasMore ? 28 : 0) + 50,

  /*
   * Text tipu po zhruba 60 znacích na řádek, pod ním odkaz do aplikace
   * a u gratulace tlačítko „Odložit do spoření“.
   */
  tip: (length: number, hasAction = false) =>
    48 +
    24 +
    Math.max(1, Math.ceil(length / 60)) * 23 +
    24 +
    (hasAction ? 52 : 0),
} as const;
