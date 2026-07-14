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
} from "@/styles/chartTheme";

export interface HorizontalBarChartItem {
  label: string;
  value: number;

  /**
   * Přímá barva, například #6965A8.
   */
  color?: string;

  /**
   * Sémantická barva aplikace.
   *
   * Použije se pouze tehdy,
   * když není zadáno color.
   */
  themeColor?: ChartThemeColorName;
}

interface HorizontalBarChartProps {
  ariaLabel: string;
  items: HorizontalBarChartItem[];
  className?: string;

  gridColor?: string;
  tickColor?: string;
  labelColor?: string;

  tooltipValueFormatter?: (
    value: number,
  ) => string;

  tickValueFormatter?: (
    value: number,
  ) => string;
}

export default function HorizontalBarChart({
  ariaLabel,
  items,
  className,

  gridColor,
  tickColor,
  labelColor,

  tooltipValueFormatter,
  tickValueFormatter,
}: HorizontalBarChartProps) {
  const safeItems = useMemo(
    () =>
      items
        .map((item) => ({
          ...item,
          value: Math.max(
            item.value,
            0,
          ),
        }))
        .filter(
          (item) =>
            item.value > 0,
        ),
    [items],
  );

  const createConfig = useCallback(
    (
      theme: ChartThemeColors,
    ): ChartConfiguration<
      "bar",
      number[],
      string
    > => {
      const resolvedItems =
        safeItems.map(
          (item, index) => ({
            ...item,

            resolvedColor:
              resolveChartColor(
                theme,
                {
                  color:
                    item.color,
                  themeColor:
                    item.themeColor,
                  fallbackIndex:
                    index,
                },
              ),
          }),
        );

      const resolvedGridColor =
        gridColor ??
        theme.border;

      const resolvedTickColor =
        tickColor ??
        theme.foregroundMuted;

      const resolvedLabelColor =
        labelColor ??
        theme.foreground;

      return {
        type: "bar",

        data: {
          labels:
            resolvedItems.map(
              (item) =>
                item.label,
            ),

          datasets: [
            {
              data:
                resolvedItems.map(
                  (item) =>
                    item.value,
                ),

              backgroundColor:
                resolvedItems.map(
                  (item) =>
                    item.resolvedColor,
                ),

              borderRadius: 999,
              borderSkipped: false,

              maxBarThickness: 26,
              categoryPercentage:
                0.72,
              barPercentage: 0.88,
            },
          ],
        },

        options: {
          indexAxis: "y",

          responsive: true,
          maintainAspectRatio:
            false,

          interaction: {
            mode: "nearest",
            intersect: false,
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

              displayColors: false,

              callbacks: {
                label: (
                  context,
                ) => {
                  const value =
                    Number(
                      context.raw ??
                        0,
                    );

                  if (
                    tooltipValueFormatter
                  ) {
                    return tooltipValueFormatter(
                      value,
                    );
                  }

                  return String(
                    value,
                  );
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
                color:
                  resolvedGridColor,

                drawTicks: false,
              },

              ticks: {
                color:
                  resolvedTickColor,

                padding: 10,

                font: {
                  weight: 700,
                },

                callback: (
                  value,
                ) => {
                  const numericValue =
                    Number(value);

                  if (
                    tickValueFormatter
                  ) {
                    return tickValueFormatter(
                      numericValue,
                    );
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
                color:
                  resolvedLabelColor,

                padding: 12,

                font: {
                  weight: 700,
                },
              },
            },
          },
        },
      };
    },
    [
      safeItems,

      gridColor,
      tickColor,
      labelColor,

      tooltipValueFormatter,
      tickValueFormatter,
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