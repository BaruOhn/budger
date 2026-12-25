"use client";

import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
} from "chart.js";

let isRegistered = false;

/**
 * Zaregistruje části Chart.js pro sloupcový graf s čárou (vývoj na Přehledu).
 *
 * Registrujeme je zvlášť od prstencového grafu, aby kód os a sloupců
 * dostaly jen stránky s tímto grafem.
 */
export function registerTrendChart() {
  if (isRegistered) return;

  ChartJS.register(
    BarController,
    BarElement,
    LineController,
    LineElement,
    PointElement,
    CategoryScale,
    LinearScale,
  );

  isRegistered = true;
}
