/*
 * Barvy motivu pro místa, kam CSS proměnné nedosáhnou: e-mail (poštovní
 * klienti proměnné nepodporují), výpočet kontrastu na serveru a barvy
 * písma avatara uložené v databázi.
 *
 * Zdrojem je `globals.css`, tady jsou jen opsané hodnoty tokenů. Že se
 * obě místa shodují, hlídá `theme-colors.test.ts` – po změně barvy
 * v CSS test připomene i tenhle soubor. Komponenty ho nepoužívají, ty
 * mají třídy (`bg-surface`, `text-primary`…).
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
