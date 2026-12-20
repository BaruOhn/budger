"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { useDialog } from "@/components/modals/DialogProvider";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";

import TipSourcesAttribution from "@/features/tips/components/TipSourcesAttribution";

/*
 * Akce uživatelského účtu sdílené uživatelským menu v sidebaru
 * a menu na mobilu (FE-1): přepnutí motivu a okno O aplikaci.
 */

/*
 * Volba motivu (FE-13): „Systém“ se řídí nastavením zařízení. Položka
 * v menu ukazuje aktuální volbu a kliknutí přepne na další v pořadí
 * Systém → Světlý → Tmavý → Systém.
 */
const THEME_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "Systém", icon: Monitor },
  { value: "light", label: "Světlý", icon: Sun },
  { value: "dark", label: "Tmavý", icon: Moon },
];

function getThemeOptionIndex(theme: string | undefined): number {
  // Neznámá nebo ještě nenačtená volba se bere jako „Systém“ (výchozí).
  return Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === theme),
  );
}

/**
 * Aktuální motiv a přepnutí na další. `theme` je uložená volba (i
 * „system“), ne skutečně použitý motiv; na serveru není známá, proto
 * se položka motivu vykresluje až v otevřeném menu.
 */
export function useThemeCycle() {
  const { theme, setTheme } = useTheme();

  const index = getThemeOptionIndex(theme);

  const current = THEME_OPTIONS[index];

  const next = THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length];

  return {
    current,
    next,
    cycle: () => setTheme(next.value),

    // Popis pro čtečky: co je zvolené a na co klik přepne.
    label: `Motiv: ${current.label}. Přepnout na ${next.label}`,
  };
}

// Okno O aplikaci se zdroji tipů a autorem ikon (licence CC BY 4.0).
export function useShowAbout() {
  const dialog = useDialog();

  return () => {
    void dialog.alert({
      title: "O aplikaci",
      description: (
        <div className="space-y-3">
          <p>Budger – aplikace pro správu osobních financí.</p>

          <TipSourcesAttribution className="text-foreground-muted" />

          <SolarIconsAttribution className="text-foreground-muted" />
        </div>
      ),
      tone: "info",
      confirmLabel: "Zavřít",
    });
  };
}
