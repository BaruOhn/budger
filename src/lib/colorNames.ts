import rawDefaultColors from "@/config/default-colors.json";

/*
 * České názvy barev palety (MOD1c) – pro dlaždici „Barva“ a pro čtečky
 * ve výběru barvy (dřív „Vybrat barvu #6965A8“).
 */
const COLOR_NAMES_BY_ID: Record<string, string> = {
  violet: "Fialová",
  lavender: "Levandulová",
  "light-lavender": "Světle levandulová",
  blue: "Modrá",
  sky: "Nebeská",
  teal: "Tyrkysová",
  mint: "Mátová",
  green: "Zelená",
  amber: "Jantarová",
  orange: "Oranžová",
  coral: "Korálová",
  red: "Červená",
  rose: "Růžová",
  pink: "Světle růžová",
  magenta: "Purpurová",
  slate: "Břidlicová",
};

const COLOR_NAMES_BY_VALUE = new Map(
  (rawDefaultColors as { id: string; value: string }[]).map((color) => [
    color.value.toLowerCase(),
    COLOR_NAMES_BY_ID[color.id],
  ]),
);

/** Název barvy z palety, u neznámé barvy obecné „Vlastní barva“. */
export function getColorName(color: string): string {
  return COLOR_NAMES_BY_VALUE.get(color.toLowerCase()) ?? "Vlastní barva";
}
