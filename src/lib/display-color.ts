import { THEME_COLORS } from "@/styles/theme-colors";

/*
 * Paleta je pastelová: ve světlém motivu má většina barev na kartě
 * kontrast pod 3 : 1 (minimum WCAG pro grafické prvky). Ve světlém motivu
 * proto vykreslujeme tmavší odstíny; uloženou barvu neměníme.
 */

/*
 * Kontrast měříme proti kartě, ne proti bílé (karta je tmavší, kontrast
 * na ní nižší).
 */
const LIGHT_THEME_SURFACE = THEME_COLORS.light.surface;

const MIN_CONTRAST = 3;

/*
 * Černou přidáváme po 1 %, abychom našli nejsvětlejší odstín, který
 * kontrast splní.
 */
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

/**
 * Vrátí kontrastní poměr dvou barev podle WCAG 2 (1 až 21).
 *
 * @returns 1 (žádný kontrast), pokud některá barva není ve tvaru #rrggbb.
 */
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
 * Smíchá dvě barvy; neplatný vstup vrátí první barvu beze změny.
 *
 * @param share Podíl druhé barvy, 0–1.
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
 * Vrátí odstín barvy pro světlý motiv – nejsvětlejší, který má na kartě
 * kontrast aspoň 3 : 1. Barvu, která ho už má, vrátí beze změny.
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
 * Vrátí barvu pro inline `style`, která se sama přizpůsobí motivu.
 *
 * `light-dark()` vybírá odstín podle `color-scheme` stránky, takže se
 * změna motivu projeví bez nového vykreslení Reactu.
 */
export function displayColor(color: string): string {
  const lightShade = getLightThemeShade(color);

  return lightShade === color ? color : `light-dark(${lightShade}, ${color})`;
}

/** Vrátí poloprůhlednou variantu barvy pro podklad (např. pod ikonou cíle). */
export function displayColorWithAlpha(color: string, percent: number): string {
  return `color-mix(in srgb, ${displayColor(color)} ${percent}%, transparent)`;
}

/**
 * Vrátí barvu pro graf podle motivu.
 *
 * Graf kreslí na plátno (canvas), které `light-dark()` nezná, proto odstín
 * vybíráme v JavaScriptu.
 */
export function chartDisplayColor(
  color: string,
  isLightTheme: boolean,
): string {
  return isLightTheme ? getLightThemeShade(color) : color;
}
