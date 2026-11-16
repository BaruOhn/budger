"use client";

import {
  Chart as ChartJS,
  ArcElement,
  DoughnutController,
  Tooltip,
} from "chart.js";

let isRegistered = false;

/*
 * Chart.js se skládá z částí, které je potřeba před použitím
 * zaregistrovat. Registruje se jen to, co aplikace používá (prstencový
 * graf a bublina s hodnotou), aby se do prohlížeče neposílal kód
 * ostatních typů grafů.
 *
 * Nový typ grafu se přidá sem: např. sloupcový potřebuje
 * BarController, BarElement, CategoryScale a LinearScale.
 */
export function registerChartJs() {
  if (isRegistered) return;

  ChartJS.register(DoughnutController, ArcElement, Tooltip);

  isRegistered = true;
}
