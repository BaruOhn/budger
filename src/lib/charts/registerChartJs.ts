// src/lib/charts/registerChartJs.ts
"use client";

import {
  Chart as ChartJS,
  ArcElement,
  DoughnutController,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";

let isRegistered = false;

export function registerChartJs() {
  if (isRegistered) return;

  ChartJS.register(
    DoughnutController,
    ArcElement,

    BarController,
    BarElement,
    CategoryScale,
    LinearScale,

    Tooltip,
    Legend,
  );

  isRegistered = true;
}
