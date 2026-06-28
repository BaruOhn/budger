// src/components/charts/DoughnutChart.tsx
"use client";

import { useMemo } from "react";
import type { ChartConfiguration } from "chart.js";
import ChartCanvas from "./ChartCanvas";

export interface DoughnutChartSegment {
  label: string;
  value: number;
  color: string;
}

interface DoughnutChartProps {
  ariaLabel: string;
  segments: DoughnutChartSegment[];
  className?: string;
  cutout?: string | number;
  borderColor?: string;
  tooltipValueFormatter?: (value: number) => string;
}

export default function DoughnutChart({
  ariaLabel,
  segments,
  className,
  cutout = "68%",
  borderColor = "transparent",
  tooltipValueFormatter,
}: DoughnutChartProps) {
  const safeSegments = useMemo(() => {
    const normalized = segments.map((segment) => ({
      ...segment,
      value: Math.max(segment.value, 0),
    }));

    const total = normalized.reduce((sum, segment) => sum + segment.value, 0);

    if (total <= 0) {
      return [
        {
          label: "Bez dat",
          value: 1,
          color: "rgba(148, 163, 184, 0.25)",
        },
      ];
    }

    return normalized;
  }, [segments]);

  const config = useMemo<ChartConfiguration<"doughnut">>(
    () => ({
      type: "doughnut",
      data: {
        labels: safeSegments.map((segment) => segment.label),
        datasets: [
          {
            data: safeSegments.map((segment) => segment.value),
            backgroundColor: safeSegments.map((segment) => segment.color),
            borderColor,
            borderWidth: 4,
            hoverOffset: 6,
            spacing: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const label = context.label ?? "";
                const value = Number(context.raw ?? 0);

                if (tooltipValueFormatter) {
                  return `${label}: ${tooltipValueFormatter(value)}`;
                }

                return `${label}: ${value}`;
              },
            },
          },
        },
      },
    }),
    [safeSegments, borderColor, cutout, tooltipValueFormatter]
  );

  return (
    <ChartCanvas
      config={config}
      ariaLabel={ariaLabel}
      className={className}
    />
  );
}