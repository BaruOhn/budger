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

/*
 * Části Chart.js pro sloupcový graf s čárou (graf vývoje na Přehledu).
 * Registrují se zvlášť od prstencového grafu (registerChartJs), takže
 * se kód os a sloupců pošle jen na stránky, které graf vývoje mají.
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
