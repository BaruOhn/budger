/*
 * Rozložení karet Přehledu do dvou sloupců. Uživatel může libovolné
 * karty skrýt, pevné rozdělení do sloupců by pak nechávalo díry nebo
 * jeden sloupec mnohem delší. Karty se proto rozdělují podle odhadnuté
 * výšky: každá jde do sloupce, který je zatím kratší.
 *
 * Výšky jsou jen odhad v pixelech podle počtu řádků v kartě (skutečnou
 * výšku server nezná). Na vyrovnání sloupců to stačí – nejde o přesnost,
 * ale aby dlouhá karta nebyla vedle tří dalších dlouhých.
 */

// Vnitřní odsazení karty nahoře a dole (p-6) a nadpis karty.
const CARD_FRAME = 48 + 40;

// Řádek se seznamem (ikona 32–36 px a mezera mezi řádky).
const LIST_ROW = 52;

export const CARD_HEIGHT = {
  monthSummary: CARD_FRAME + 210,

  // Graf mimo horní řadu má jen nejmenší výšku (min-h-44) a legendu.
  trend: CARD_FRAME + 30 + 176,

  // Karta bez dat (rozpočet nebo cíl zatím nevytvořený): věta a odkaz.
  empty: CARD_FRAME + 60,

  savingsGoal: CARD_FRAME + 110,

  expenseCategories: (rows: number) => CARD_FRAME + 16 + rows * LIST_ROW,

  // Částka, lišta a popisek; kategorie pod čarou.
  budget: (categories: number) =>
    CARD_FRAME + 110 + (categories > 0 ? 44 + categories * LIST_ROW : 0),

  // Řádky, případně „a další…“ a součty pod čarou.
  upcoming: (rows: number, hasMore: boolean) =>
    CARD_FRAME + 16 + rows * 44 + (hasMore ? 28 : 0) + 50,

  // Tip má jeden až několik řádků textu (zhruba 60 znaků na řádek),
  // pod ním řádek se zdrojem nebo odkazem do aplikace, u gratulace
  // tlačítko „Odložit do spoření“.
  tip: (length: number, hasAction = false) =>
    48 +
    24 +
    Math.max(1, Math.ceil(length / 60)) * 26 +
    24 +
    (hasAction ? 52 : 0),
} as const;

export interface DashboardLayoutCard<T> {
  card: T;
  height: number;
}

/**
 * Rozdělí karty (v pořadí důležitosti) do dvou sloupců: každá jde do
 * sloupce, který je zatím kratší, při shodě do levého. Pořadí karet
 * uvnitř sloupce zůstává stejné jako na vstupu.
 */
export function splitIntoColumns<T>(
  cards: readonly DashboardLayoutCard<T>[],
): [T[], T[]] {
  const left: T[] = [];
  const right: T[] = [];

  let leftHeight = 0;
  let rightHeight = 0;

  for (const { card, height } of cards) {
    if (leftHeight <= rightHeight) {
      left.push(card);
      leftHeight += height;
    } else {
      right.push(card);
      rightHeight += height;
    }
  }

  return [left, right];
}
