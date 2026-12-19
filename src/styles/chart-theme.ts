import { chartDisplayColor } from "@/lib/displayColor";

const CHART_THEME_VARIABLES = {
  background: "--background",

  surface: "--surface",
  surfaceSubtle: "--surface-subtle",
  surfaceActive: "--surface-active",

  foreground: "--foreground",
  foregroundMuted: "--foreground-muted",

  border: "--border",

  primary: "--primary",
  secondary: "--secondary",
  accent: "--accent",

  info: "--info",
  success: "--success",
  warning: "--warning",
  danger: "--danger",
} as const;

export type ChartThemeColorName = keyof typeof CHART_THEME_VARIABLES;

export type ChartThemeColors = Record<ChartThemeColorName, string> & {
  data: readonly string[];

  // Světlý motiv – barvy kategorií a cílů se v grafu ztmaví (displayColor).
  isLight: boolean;
};

const DATA_COLOR_VARIABLES = [
  "--data-1",
  "--data-2",
  "--data-3",
  "--data-4",
  "--data-5",
  "--data-6",
] as const;

/*
 * Barvy grafů jsou jen tokeny z `globals.css` – žádné záložní hodnoty
 * tu nejsou. Dřív je soubor měl opsané a po úpravě palety zastaraly.
 */
function readCssVariable(styles: CSSStyleDeclaration, variable: string) {
  return styles.getPropertyValue(variable).trim();
}

export function readChartThemeColors(element: Element): ChartThemeColors {
  const styles = getComputedStyle(element);

  const semanticColors = Object.fromEntries(
    Object.entries(CHART_THEME_VARIABLES).map(([name, variable]) => [
      name,
      readCssVariable(styles, variable),
    ]),
  ) as Record<ChartThemeColorName, string>;

  const data = DATA_COLOR_VARIABLES.map((variable) =>
    readCssVariable(styles, variable),
  );

  // `color-scheme` nastavuje motiv v globals.css (light / dark).
  const isLight = styles.colorScheme !== "dark";

  return { ...semanticColors, data, isLight };
}

interface ResolveChartColorOptions {
  color?: string;
  themeColor?: ChartThemeColorName;
  fallbackIndex?: number;
}

export function resolveChartColor(
  theme: ChartThemeColors,
  { color, themeColor, fallbackIndex = 0 }: ResolveChartColorOptions,
): string {
  // Vlastní barva (kategorie) se ve světlém motivu ztmaví jako jinde.
  if (color) {
    return chartDisplayColor(color, theme.isLight);
  }

  if (themeColor) {
    return theme[themeColor];
  }

  return theme.data[fallbackIndex % theme.data.length];
}
