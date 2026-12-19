/*
 * Barvy a zaoblení pro grafy. Chart.js kreslí na canvas a CSS třídy ani
 * proměnné nezná, proto se tokeny z `globals.css` čtou z vypočteného
 * stylu. Opsané hodnoty tu nejsou – po úpravě palety by zastaraly.
 * Barvy kategorií a cílů dostávají grafy zvlášť (`chartDisplayColor`).
 */
const COLOR_VARIABLES = {
  surfaceActive: "--surface-active",

  foreground: "--foreground",
  foregroundMuted: "--foreground-muted",

  border: "--border",

  primary: "--primary",
  info: "--info",
  success: "--success",
} as const;

export type ChartThemeColors = Record<keyof typeof COLOR_VARIABLES, string> & {
  // Světlý motiv – barvy kategorií a cílů se v grafu ztmaví (displayColor).
  isLight: boolean;
};

export function readChartThemeColors(element: Element): ChartThemeColors {
  const styles = getComputedStyle(element);

  const colors = Object.fromEntries(
    Object.entries(COLOR_VARIABLES).map(([name, variable]) => [
      name,
      styles.getPropertyValue(variable).trim(),
    ]),
  ) as Record<keyof typeof COLOR_VARIABLES, string>;

  // `color-scheme` nastavuje motiv v globals.css (light / dark).
  return { ...colors, isLight: styles.colorScheme !== "dark" };
}

/** Zaoblení z `globals.css` v pixelech (tokeny jsou v `rem`). */
export function readRadius(element: Element, name: "small"): number {
  const rem = parseFloat(
    getComputedStyle(element).getPropertyValue(`--radius-${name}`),
  );

  const rootFontSize = parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );

  return rem * rootFontSize;
}
