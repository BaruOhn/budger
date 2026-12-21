/*
 * Hodnoty tokenů z `globals.css` opisujeme pro místa, kam CSS proměnné
 * nedosáhnou (e-mail a výpočty kontrastu v JavaScriptu). Shodu
 * s `globals.css` hlídá `theme-colors.test.ts`.
 */
export const THEME_COLORS = {
  light: {
    background: "#FFFFFF",
    surface: "#F7F7FC",
    foreground: "#1F1F25",
    "foreground-muted": "#5F606B",
    primary: "#6965A8",
    "primary-foreground": "#FFFFFF",
    border: "#D9D9E2",
  },
  dark: { foreground: "#F7F7FB" },
} as const;
