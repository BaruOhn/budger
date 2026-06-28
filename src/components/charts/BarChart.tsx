// src/components/charts/HorizontalBarChart.tsx
"use client";

import { useMemo } from "react";
import type { ChartConfiguration } from "chart.js";
import ChartCanvas from "./ChartCanvas";

export interface HorizontalBarChartItem {
  label: string;
  value: number;
  color: string;
}

interface HorizontalBarChartProps {
  ariaLabel: string;
  items: HorizontalBarChartItem[];
  className?: string;
  gridColor?: string;
  tickColor?: string;
  tooltipValueFormatter?: (value: number) => string;
  tickValueFormatter?: (value: number) => string;
}

export default function HorizontalBarChart({
  ariaLabel,
  items,
  className,
  gridColor = "rgba(148, 163, 184, 0.16)",
  tickColor = "#64748b",
  tooltipValueFormatter,
  tickValueFormatter,
}: HorizontalBarChartProps) {
  const safeItems = useMemo(
    () =>
      items
        .map((item) => ({
          ...item,
          value: Math.max(item.value, 0),
        }))
        .filter((item) => item.value > 0),
    [items]
  );

  const config = useMemo<ChartConfiguration<"bar", number[], string>>(
    () => ({
      type: "bar",
      data: {
        labels: safeItems.map((item) => item.label),
        datasets: [
          {
            data: safeItems.map((item) => item.value),
            backgroundColor: safeItems.map((item) => item.color),
            borderRadius: 999,
            borderSkipped: false,
            maxBarThickness: 28,
            categoryPercentage: 0.7,
            barPercentage: 0.9,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = Number(context.raw ?? 0);

                if (tooltipValueFormatter) {
                  return tooltipValueFormatter(value);
                }

                return String(value);
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            border: {
              display: false,
            },
            grid: {
              color: gridColor,
            },
            ticks: {
              color: tickColor,
              font: {
                weight: 700,
              },
              callback: (value) => {
                const numericValue = Number(value);

                if (tickValueFormatter) {
                  return tickValueFormatter(numericValue);
                }

                return numericValue;
              },
            },
          },
          y: {
            border: {
              display: false,
            },
            grid: {
              display: false,
            },
            ticks: {
              color: tickColor,
              font: {
                weight: 700,
              },
            },
          },
        },
      },
    }),
    [
      safeItems,
      gridColor,
      tickColor,
      tooltipValueFormatter,
      tickValueFormatter,
    ]
  );

  return (
    <ChartCanvas
      config={config}
      ariaLabel={ariaLabel}
      className={className}
    />
  );
}