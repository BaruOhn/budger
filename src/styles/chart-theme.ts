/*
 * Chart.js kreslí na plátno (canvas) a CSS třídy ani proměnné nezná. Tokeny
 * z `globals.css` proto čteme z vypočteného stylu stránky.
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
  // Ve světlém motivu barvy kategorií a cílů ztmavíme (`chartDisplayColor`).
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

  return { ...colors, isLight: styles.colorScheme !== "dark" };
}

/** Vrátí zaoblení z `globals.css` v pixelech (Chart.js `rem` nezná). */
export function readRadius(element: Element, name: "small"): number {
  const rem = parseFloat(
    getComputedStyle(element).getPropertyValue(`--radius-${name}`),
  );

  const rootFontSize = parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );

  return rem * rootFontSize;
}
