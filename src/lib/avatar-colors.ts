import { ActionError } from "@/lib/action-result";
import { getColorName } from "@/lib/color-names";
import { DEFAULT_COLORS } from "@/lib/default-colors";
import { contrastRatio, mixColors } from "@/lib/display-color";
import { THEME_COLORS } from "@/styles/theme-colors";

/*
 * Barvy avatara (NEW-8 S1, rozhodnutí 31). Od 20. 12. 2026 si uživatel
 * vybírá z hotových kombinací pozadí a písma, dřív každou barvu zvlášť –
 * většina takových dvojic se špatně četla. `null` = výchozí fialový
 * avatar podle motivu.
 *
 * Barvy se zobrazují přesně, v obou motivech stejně. Ztmavení palety pro
 * světlý motiv (`displayColor`) tu není potřeba: čitelnost zajišťuje
 * písmo, ne kontrast plochy s okolím.
 */
export interface AvatarColors {
  background: string;
  text: string;
}

export interface AvatarCombination extends AvatarColors {
  // Popisek pro čtečky, např. „Modrá, tmavá“.
  name: string;
}

// Kontrast písma s pozadím – minimum WCAG AA pro běžný text.
export const AVATAR_MIN_CONTRAST = 4.5;

/*
 * Barevné písmo na světlém a tmavém odstínu má přísnější cíl: iniciály
 * jsou drobné a u tmavě fialové nebo vínové bylo 4,5 : 1 slabé.
 */
const TONAL_CONTRAST = 6;

const WHITE = "#ffffff";
const BLACK = "#000000";

// Světlé a tmavé písmo = barvy textu aplikace.
const LIGHT_TEXT = THEME_COLORS.dark.foreground;
const DARK_TEXT = THEME_COLORS.light.foreground;

// Podíl bílé / černé, kterou se barva palety zesvětlí nebo ztmaví.
const LIGHT_SHARE = 0.65;
const DARK_SHARE = 0.55;
const SHADE_STEP = 0.02;

/**
 * Odstín barvy čitelný na daném pozadí: přidává bílou nebo černou, dokud
 * kontrast nestačí. Písmo tak zůstane v barvě avatara, ne šedé.
 */
function readableShade(
  color: string,
  background: string,
  towards: string,
  minContrast: number,
) {
  let share = 0;
  let shade = color;

  while (contrastRatio(shade, background) < minContrast && share < 1) {
    share = Math.min(1, share + SHADE_STEP);
    shade = mixColors(color, towards, share);
  }

  return shade;
}

function lightCombination(color: string): AvatarColors {
  const background = mixColors(color, WHITE, LIGHT_SHARE);

  return {
    background,
    text: readableShade(color, background, BLACK, TONAL_CONTRAST),
  };
}

// Barva palety beze změny a světlé nebo tmavé písmo – to čitelnější.
function vividCombination(color: string): AvatarColors {
  const isLightTextBetter =
    contrastRatio(LIGHT_TEXT, color) > contrastRatio(DARK_TEXT, color);

  return {
    background: color,
    text: isLightTextBetter
      ? readableShade(LIGHT_TEXT, color, WHITE, AVATAR_MIN_CONTRAST)
      : readableShade(DARK_TEXT, color, BLACK, AVATAR_MIN_CONTRAST),
  };
}

function darkCombination(color: string): AvatarColors {
  const background = mixColors(color, BLACK, DARK_SHARE);

  return {
    background,
    text: readableShade(color, background, WHITE, TONAL_CONTRAST),
  };
}

function buildCombinations(
  toneName: string,
  build: (color: string) => AvatarColors,
): AvatarCombination[] {
  return DEFAULT_COLORS.map((color) => {
    const { background, text } = build(color);

    return {
      name: `${getColorName(color)}, ${toneName}`,
      background: background.toUpperCase(),
      text: text.toUpperCase(),
    };
  });
}

/**
 * Nabídka avatarů: každá barva palety ve třech podobách. Odstíny se
 * počítají z palety, takže změna palety změní i nabídku.
 */
export const AVATAR_COMBINATION_GROUPS: readonly {
  title: string;
  combinations: readonly AvatarCombination[];
}[] = [
  {
    title: "Světlé",
    combinations: buildCombinations("světlá", lightCombination),
  },
  { title: "Syté", combinations: buildCombinations("sytá", vividCombination) },
  { title: "Tmavé", combinations: buildCombinations("tmavá", darkCombination) },
];

const COMBINATIONS = AVATAR_COMBINATION_GROUPS.flatMap(
  (group) => group.combinations,
);

function normalizeHex(value: string | null): string | null {
  const trimmed = value?.trim() ?? "";

  return /^#[0-9a-f]{6}$/i.test(trimmed) ? trimmed.toUpperCase() : null;
}

/**
 * Barvy z databáze (dva volitelné sloupce) pro zobrazení. Nemusí být
 * v dnešní nabídce: dřív uložené dvojice platí dál a změna odstínů
 * uživateli avatar nezmění. Neplatná nebo poloviční dvojice = výchozí.
 */
export function toAvatarColors(
  background: string | null,
  text: string | null,
): AvatarColors | null {
  const normalizedBackground = normalizeHex(background);
  const normalizedText = normalizeHex(text);

  if (!normalizedBackground || !normalizedText) {
    return null;
  }

  return { background: normalizedBackground, text: normalizedText };
}

/**
 * Ověří barvy z formuláře: `null` vrátí avatar na výchozí, jinak musí
 * jít o kombinaci z nabídky.
 */
export function parseAvatarColors(value: unknown): AvatarColors | null {
  if (value === null) {
    return null;
  }

  const { background, text } =
    typeof value === "object" ? (value as Record<string, unknown>) : {};

  const combination = COMBINATIONS.find(
    (option) => option.background === background && option.text === text,
  );

  if (!combination) {
    throw new ActionError("Vyber barvy avatara z nabídky.");
  }

  return { background: combination.background, text: combination.text };
}
