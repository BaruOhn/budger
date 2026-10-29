"use client";

import {
  useCallback,
  useMemo,
} from "react";

import type {
  ChartConfiguration,
} from "chart.js";

import ChartCanvas from "./ChartCanvas";

import {
  resolveChartColor,
  type ChartThemeColorName,
  type ChartThemeColors,
} from "@/styles/chart-theme";

export interface DoughnutChartSegment {
  label: string;
  value: number;

  /**
   * Přímá barva, například barva kategorie.
   */
  color?: string;

  /**
   * Sémantická barva z tématu aplikace.
   */
  themeColor?: ChartThemeColorName;
}

interface DoughnutChartProps {
  ariaLabel: string;
  segments:
    DoughnutChartSegment[];

  className?: string;

  cutout?: string | number;

  borderColor?: string;
  borderWidth?: number;

  tooltipValueFormatter?: (
    value: number,
  ) => string;
}

export default function DoughnutChart({
  ariaLabel,
  segments,

  className,

  cutout = "46%",

  borderColor,
  borderWidth = 0,

  tooltipValueFormatter,
}: DoughnutChartProps) {
  const normalizedSegments =
    useMemo(
      () =>
        segments.map(
          (segment) => ({
            ...segment,

            value: Math.max(
              segment.value,
              0,
            ),
          }),
        ),
      [segments],
    );

  const createConfig = useCallback(
    (
      theme: ChartThemeColors,
    ): ChartConfiguration<"doughnut"> => {
      const total =
        normalizedSegments.reduce(
          (sum, segment) =>
            sum +
            segment.value,
          0,
        );

      const safeSegments =
        total > 0
          ? normalizedSegments.map(
              (
                segment,
                index,
              ) => ({
                ...segment,

                resolvedColor:
                  resolveChartColor(
                    theme,
                    {
                      color:
                        segment.color,

                      themeColor:
                        segment.themeColor,

                      fallbackIndex:
                        index,
                    },
                  ),
              }),
            )
          : [
              {
                label: "Bez dat",
                value: 1,

                resolvedColor:
                  theme.surfaceActive,
              },
            ];

      const resolvedBorderColor =
        borderColor ??
        theme.surface;

      return {
        type: "doughnut",

        data: {
          labels:
            safeSegments.map(
              (segment) =>
                segment.label,
            ),

          datasets: [
            {
              data:
                safeSegments.map(
                  (segment) =>
                    segment.value,
                ),

              backgroundColor:
                safeSegments.map(
                  (segment) =>
                    segment.resolvedColor,
                ),

              borderColor:
                resolvedBorderColor,

              borderWidth,

              spacing: 0,

              hoverOffset: 4,

              hoverBorderWidth:
                borderWidth,
            },
          ],
        },

        options: {
          responsive: true,

          maintainAspectRatio:
            false,

          cutout,

          interaction: {
            mode: "nearest",
            intersect: true,
          },

          plugins: {
            legend: {
              display: false,
            },

            tooltip: {
              backgroundColor:
                theme.surface,

              titleColor:
                theme.foreground,

              bodyColor:
                theme.foregroundMuted,

              borderColor:
                theme.border,

              borderWidth: 1,

              cornerRadius: 16,
              padding: 12,

              usePointStyle: true,
              boxPadding: 6,

              callbacks: {
                label: (
                  context,
                ) => {
                  const label =
                    context.label ??
                    "";

                  const value =
                    Number(
                      context.raw ??
                        0,
                    );

                  if (
                    tooltipValueFormatter
                  ) {
                    return `${label}: ${tooltipValueFormatter(
                      value,
                    )}`;
                  }

                  return `${label}: ${value}`;
                },
              },
            },
          },
        },
      };
    },
    [
      normalizedSegments,

      borderColor,
      borderWidth,
      cutout,

      tooltipValueFormatter,
    ],
  );

  return (
    <ChartCanvas
      createConfig={createConfig}
      ariaLabel={ariaLabel}
      className={className}
    />
  );
}