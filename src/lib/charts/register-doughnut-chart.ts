"use client";

import {
  Chart as ChartJS,
  ArcElement,
  DoughnutController,
  Tooltip,
} from "chart.js";

let isRegistered = false;

/**
 * Zaregistruje části Chart.js pro prstencový graf.
 *
 * Registruje se jen to, co graf potřebuje, aby se do prohlížeče
 * neposílal kód ostatních typů grafů.
 */
export function registerDoughnutChart() {
  if (isRegistered) return;

  ChartJS.register(DoughnutController, ArcElement, Tooltip);

  isRegistered = true;
}
