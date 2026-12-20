/*
 * Odhad výšky karet Přehledu v pixelech podle počtu řádků v kartě.
 * Skutečnou výšku server nezná – změří ji až prohlížeč (`DashboardMasonry`).
 * Odhad slouží jen pro první vykreslení, aby mozaika karet nebyla do
 * změření rozházená; nejde o přesnost.
 */

// Vnitřní odsazení karty nahoře a dole (p-6) a nadpis karty.
const CARD_FRAME = 48 + 40;

// Řádek se seznamem (ikona 32–36 px a mezera mezi řádky).
const LIST_ROW = 56;

export const CARD_HEIGHT = {
  monthSummary: CARD_FRAME + 262,

  // Graf má nejmenší výšku (min-h-58.5) a nad ním legendu.
  trend: CARD_FRAME + 30 + 234,

  // Karta bez dat (rozpočet nebo cíl zatím nevytvořený): věta a odkaz.
  empty: CARD_FRAME + 60,

  savingsGoal: CARD_FRAME + 110,

  expenseCategories: (rows: number) => CARD_FRAME + 16 + rows * LIST_ROW,

  // Částka, lišta a popisek; kategorie pod čarou.
  budget: (categories: number) =>
    CARD_FRAME + 110 + (categories > 0 ? 44 + categories * LIST_ROW : 0),

  // Řádky, případně „a další…“ a součty pod čarou.
  upcoming: (rows: number, hasMore: boolean) =>
    CARD_FRAME + 16 + rows * 48 + (hasMore ? 28 : 0) + 50,

  // Tip má jeden až několik řádků textu (zhruba 60 znaků na řádek),
  // pod ním řádek se zdrojem nebo odkazem do aplikace, u gratulace
  // tlačítko „Odložit do spoření“.
  tip: (length: number, hasAction = false) =>
    48 +
    24 +
    Math.max(1, Math.ceil(length / 60)) * 23 +
    24 +
    (hasAction ? 52 : 0),
} as const;
