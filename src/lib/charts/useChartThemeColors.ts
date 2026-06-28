// src/lib/charts/useChartThemeColors.ts
"use client";

import { useEffect, useState } from "react";

interface ChartThemeColors {
  accent: string;
  secondary: string;
  background: string;
  surface: string;
  error: string;
}

const FALLBACK_COLORS: ChartThemeColors = {
  accent: "#22c55e",
  secondary: "#e5e7eb",
  background: "#f8fafc",
  surface: "#ffffff",
  error: "#ef4444",
};

function readCssVariable(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;

  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();

  return value || fallback;
}

export function useChartThemeColors() {
  const [colors, setColors] = useState<ChartThemeColors>(FALLBACK_COLORS);

  useEffect(() => {
    const updateColors = () => {
      setColors({
        accent: readCssVariable("--color-accent", FALLBACK_COLORS.accent),
        secondary: readCssVariable("--color-secondary", FALLBACK_COLORS.secondary),
        background: readCssVariable("--color-background", FALLBACK_COLORS.background),
        surface: readCssVariable("--color-surface", FALLBACK_COLORS.surface),
        error: readCssVariable("--color-error", FALLBACK_COLORS.error),
      });
    };

    updateColors();

    const observer = new MutationObserver(updateColors);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    return () => observer.disconnect();
  }, []);

  return colors;
}