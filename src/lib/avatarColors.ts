import { ActionError } from "@/lib/action-result";
import { normalizeDefaultColor } from "@/lib/defaultColors";
import { displayColor } from "@/lib/displayColor";
import { THEME_COLORS } from "@/styles/theme-colors";

/*
 * Barvy avatara (NEW-8 S1, rozhodnutí 31): pozadí i text vybere
 * uživatel z palety aplikace. Kontrast se záměrně neomezuje – je to
 * volba uživatele. `null` = výchozí fialový avatar podle motivu.
 */
export interface AvatarColors {
  background: string;
  text: string;
}

/*
 * Písmo avatara může mít navíc tmavou a světlou barvu – odstíny textu
 * aplikace (`--foreground` světlého a tmavého motivu v `globals.css`).
 * Jinde v aplikaci (kategorie, peněženky…) na výběr nejsou.
 */
export const AVATAR_TEXT_EXTRA_COLORS = [
  { value: THEME_COLORS.light.foreground, name: "Tmavá" },
  { value: THEME_COLORS.dark.foreground, name: "Světlá" },
] as const;

function normalizeAvatarTextColor(value: string | null): string | null {
  const extra = AVATAR_TEXT_EXTRA_COLORS.find(
    (color) => color.value.toLowerCase() === value?.trim().toLowerCase(),
  );

  return extra?.value ?? normalizeDefaultColor(value);
}

/**
 * Barva avatara pro CSS. Barvy palety se ve světlém motivu ztmavují
 * stejně jako vzorky ve výběru (`displayColor`); tmavá a světlá barva
 * písma se zobrazí přesně – ztmavená bílá by nebyla bílá.
 */
export function avatarDisplayColor(color: string): string {
  const isExtra = AVATAR_TEXT_EXTRA_COLORS.some(
    (extra) => extra.value === color,
  );

  return isExtra ? color : displayColor(color);
}

/**
 * Barvy z databáze (dva volitelné sloupce) pro zobrazení. Neplatná nebo
 * jen polovičně vyplněná dvojice (např. barva odebraná z palety) se
 * zobrazí jako výchozí avatar.
 */
export function toAvatarColors(
  background: string | null,
  text: string | null,
): AvatarColors | null {
  const normalizedBackground = normalizeDefaultColor(background);
  const normalizedText = normalizeAvatarTextColor(text);

  if (!normalizedBackground || !normalizedText) {
    return null;
  }

  return { background: normalizedBackground, text: normalizedText };
}

/**
 * Ověří barvy z formuláře. `null` vrátí avatar na výchozí; jinak musí
 * být pozadí z palety a písmo z palety nebo tmavá / světlá barva.
 */
export function parseAvatarColors(value: unknown): AvatarColors | null {
  if (value === null) {
    return null;
  }

  if (typeof value !== "object") {
    throw new ActionError("Vyber barvy avatara z nabízené palety.");
  }

  const { background, text } = value as Record<string, unknown>;

  const parsed = toAvatarColors(
    typeof background === "string" ? background : null,
    typeof text === "string" ? text : null,
  );

  if (!parsed) {
    throw new ActionError("Vyber barvy avatara z nabízené palety.");
  }

  return parsed;
}
