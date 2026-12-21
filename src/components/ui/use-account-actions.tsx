"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { useDialog } from "@/components/modals/DialogProvider";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";
import TipSourcesAttribution from "@/features/tips/components/TipSourcesAttribution";

// Akce účtu sdílené uživatelským menu v sidebaru a menu na mobilu.

// Jedna položka menu přepíná dokola Systém → Světlý → Tmavý.
const THEME_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "Systém", icon: Monitor },
  { value: "light", label: "Světlý", icon: Sun },
  { value: "dark", label: "Tmavý", icon: Moon },
];

function getThemeOptionIndex(theme: string | undefined): number {
  // Neznámou nebo ještě nenačtenou volbu bereme jako výchozí „Systém“.
  return Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === theme),
  );
}

/**
 * Vrátí zvolený motiv a funkci pro přepnutí na další.
 *
 * Volba na serveru není známá, proto položku motivu vykreslujeme až
 * v otevřeném menu.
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

    label: `Motiv: ${current.label}. Přepnout na ${next.label}`,
  };
}

// Licence ikon (CC BY 4.0) vyžaduje uvést autora, proto okno O aplikaci.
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
      confirmLabel: "Zavřít",
    });
  };
}
