import { THEME_COLORS } from "@/styles/theme-colors";

/*
 * Barvy kategorií, štítků, peněženek a cílů jsou v databázi jako hex
 * z palety (`config/default-colors.json`). Paleta je pastelová, takže
 * ve světlém motivu má většina barev na světlém podkladu kontrast pod
 * 3 : 1 (minimum WCAG pro grafické prvky). Ve světlém motivu proto
 * zobrazujeme tmavší odstín – uložená barva se nemění, mění se jen
 * vykreslení. V tmavém motivu zůstává barva beze změny.
 */

// Nejsvětlejší podklad, na kterém se barvy ve světlém motivu objevují
// (karta `--surface`); na bílém pozadí je kontrast o něco vyšší.
const LIGHT_THEME_SURFACE = THEME_COLORS.light.surface;

const MIN_CONTRAST = 3;

// Krok ztmavení (podíl černé) – 1 % stačí na plynulý výsledek.
const SHADE_STEP = 0.01;

type Rgb = [number, number, number];

function parseHex(hex: string): Rgb | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());

  if (!match) {
    return null;
  }

  const value = match[1];

  return [0, 2, 4].map((offset) =>
    parseInt(value.slice(offset, offset + 2), 16),
  ) as Rgb;
}

function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

// Relativní jas podle WCAG 2.
function relativeLuminance(rgb: Rgb): number {
  const [red, green, blue] = rgb.map((channel) => {
    const value = channel / 255;

    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(first: string, second: string): number {
  const firstRgb = parseHex(first);
  const secondRgb = parseHex(second);

  if (!firstRgb || !secondRgb) {
    return 1;
  }

  const [lighter, darker] = [
    relativeLuminance(firstRgb),
    relativeLuminance(secondRgb),
  ].sort((a, b) => b - a);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Smíchá barvu s jinou; `share` je podíl druhé barvy (0–1). Neplatný
 * vstup vrací první barvu beze změny.
 */
export function mixColors(color: string, other: string, share: number): string {
  const rgb = parseHex(color);
  const otherRgb = parseHex(other);

  if (!rgb || !otherRgb) {
    return color;
  }

  return toHex(
    rgb.map(
      (channel, index) => channel * (1 - share) + otherRgb[index] * share,
    ) as Rgb,
  );
}

const lightShadeCache = new Map<string, string>();

/**
 * Odstín barvy pro světlý motiv: barvu postupně míchá s černou, dokud
 * nemá na kartě kontrast aspoň 3 : 1. Barvy, které ho už mají (fialová,
 * růžová, břidlicová…), vrací beze změny. Neplatný vstup vrací, jak je.
 */
export function getLightThemeShade(color: string): string {
  const cached = lightShadeCache.get(color);

  if (cached) {
    return cached;
  }

  const rgb = parseHex(color);

  if (!rgb) {
    return color;
  }

  let shade = rgb;
  let blackShare = 0;

  while (
    contrastRatio(toHex(shade), LIGHT_THEME_SURFACE) < MIN_CONTRAST &&
    blackShare < 1
  ) {
    blackShare = Math.min(1, blackShare + SHADE_STEP);

    shade = rgb.map((channel) => channel * (1 - blackShare)) as Rgb;
  }

  const result = blackShare === 0 ? color : toHex(shade);

  lightShadeCache.set(color, result);

  return result;
}

/**
 * Barva pro CSS (inline `style`): `light-dark()` vybere odstín podle
 * `color-scheme` stránky, který nastavuje motiv v `globals.css`.
 * Změna motivu se tak projeví bez nového vykreslení Reactu.
 */
export function displayColor(color: string): string {
  const lightShade = getLightThemeShade(color);

  return lightShade === color ? color : `light-dark(${lightShade}, ${color})`;
}

/**
 * Průhledná varianta barvy pro podklad (např. 20 % pod ikonou cíle).
 */
export function displayColorWithAlpha(color: string, percent: number): string {
  return `color-mix(in srgb, ${displayColor(color)} ${percent}%, transparent)`;
}

/**
 * Barva pro graf: plátno (canvas) `light-dark()` neumí, proto se odstín
 * vybere podle motivu, který graf načetl při vytvoření.
 */
export function chartDisplayColor(
  color: string,
  isLightTheme: boolean,
): string {
  return isLightTheme ? getLightThemeShade(color) : color;
}
