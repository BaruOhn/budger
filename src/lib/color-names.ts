import rawDefaultColors from "@/config/default-colors.json";

/*
 * Paleta v JSON má jen technické identifikátory, české názvy proto
 * doplňujeme zde (pro popisky v rozhraní a čtečky obrazovky).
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

/** Vrátí český název barvy z palety, u jiné barvy „Vlastní barva“. */
export function getColorName(color: string): string {
  return COLOR_NAMES_BY_VALUE.get(color.toLowerCase()) ?? "Vlastní barva";
}
