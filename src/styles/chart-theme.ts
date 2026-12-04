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

const CHART_THEME_FALLBACKS: Record<ChartThemeColorName, string> = {
  background: "#FFFFFF",

  surface: "#F6F6FE",
  surfaceSubtle: "#F1F1FF",
  surfaceActive: "#E3E5F0",

  foreground: "#1F1F25",
  foregroundMuted: "#656565",

  border: "#D9D9D9",

  primary: "#6965A8",
  secondary: "#C0BDEB",
  accent: "#77BFA3",

  info: "#769EDB",
  success: "#A7D977",
  warning: "#FCB965",
  danger: "#FF686B",
};

const DATA_COLOR_VARIABLES = [
  "--data-1",
  "--data-2",
  "--data-3",
  "--data-4",
  "--data-5",
  "--data-6",
] as const;

const DATA_COLOR_FALLBACKS = [
  "#D26075",
  "#FA80A3",
  "#FF8B94",
  "#FFAAA5",
  "#FFD3B6",
  "#77BFA3",
] as const;

function readCssVariable(
  styles: CSSStyleDeclaration,
  variable: string,
  fallback: string,
): string {
  const value = styles.getPropertyValue(variable).trim();

  return value || fallback;
}

export function readChartThemeColors(element: Element): ChartThemeColors {
  const styles = getComputedStyle(element);

  const semanticColors = Object.fromEntries(
    Object.entries(CHART_THEME_VARIABLES).map(([name, variable]) => [
      name,
      readCssVariable(
        styles,
        variable,
        CHART_THEME_FALLBACKS[name as ChartThemeColorName],
      ),
    ]),
  ) as Record<ChartThemeColorName, string>;

  const data = DATA_COLOR_VARIABLES.map((variable, index) =>
    readCssVariable(styles, variable, DATA_COLOR_FALLBACKS[index]),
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
