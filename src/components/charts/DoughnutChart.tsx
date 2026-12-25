"use client";

import { useCallback, useMemo } from "react";
import type { ArcElement, Chart, ChartConfiguration, Plugin } from "chart.js";

import { dimChartColor } from "@/lib/charts/chart-colors";
import { chartDisplayColor } from "@/lib/display-color";
import type { ChartThemeColors } from "@/styles/chart-theme";

import ChartCanvas from "./ChartCanvas";

export interface DoughnutChartSegment {
  label: string;
  value: number;
  // Barva z palety (kategorie nebo štítku); ve světlém motivu ji ztmavíme.
  color: string;
  // Výseč mimo aktuální výběr.
  dimmed?: boolean;
}

// Výseč mimo výběr je průhlednější než sloupce grafů.
const DOUGHNUT_DIM_ALPHA = "4D";

// Graf začíná nahoře (−90°) a po celém kruhu končí opět nahoře.
const RING_END_ANGLE = -Math.PI / 2 + 2 * Math.PI;

const settledCharts = new WeakSet<Chart<"doughnut">>();
const settledArcs = new WeakSet<ArcElement>();

/*
 * Nové výseče otevíráme z konce prstence.
 */
const growNewArcsPlugin: Plugin<"doughnut"> = {
  id: "budgerGrowNewArcs",

  beforeDatasetsUpdate(chart) {
    // První vykreslení necháme beze změny, graf se ukáže hned hotový.
    if (!settledCharts.has(chart)) {
      return;
    }

    chart.data.datasets.forEach((_, index) => {
      for (const arc of chart.getDatasetMeta(index).data as ArcElement[]) {
        if (!settledArcs.has(arc)) {
          Object.assign(arc, {
            startAngle: RING_END_ANGLE,
            endAngle: RING_END_ANGLE,
            circumference: 0,
          });
        }
      }
    });
  },

  afterDatasetsUpdate(chart) {
    settledCharts.add(chart);

    chart.data.datasets.forEach((_, index) => {
      for (const arc of chart.getDatasetMeta(index).data as ArcElement[]) {
        settledArcs.add(arc);
      }
    });
  },
};

/** Vykreslí prstencový graf podílů (výdaje podle kategorií, štítků). */
export default function DoughnutChart({
  ariaLabel,
  segments,
  className,
  cutout = "46%",
  tooltipValueFormatter,
  onSegmentClick,
}: {
  ariaLabel: string;
  segments: DoughnutChartSegment[];
  className?: string;
  cutout?: string | number;
  // Text hodnoty v bublině; `index` je pořadí výseče v `segments`.
  tooltipValueFormatter?: (value: number, index: number) => string;
  // Klik na výseč; pro klávesnici má mít graf i klikatelnou legendu.
  onSegmentClick?: (index: number) => void;
}) {
  const normalizedSegments = useMemo(
    () =>
      segments.map((segment) => ({
        ...segment,
        value: Math.max(segment.value, 0),
      })),
    [segments],
  );

  const createConfig = useCallback(
    (theme: ChartThemeColors): ChartConfiguration<"doughnut"> => {
      const total = normalizedSegments.reduce(
        (sum, segment) => sum + segment.value,
        0,
      );

      // Bez dat kreslíme šedý prstenec, aby karta nezůstala prázdná.
      const safeSegments =
        total > 0
          ? normalizedSegments.map((segment) => ({
              ...segment,
              resolvedColor: dimChartColor(
                chartDisplayColor(segment.color, theme.isLight),
                segment.dimmed,
                DOUGHNUT_DIM_ALPHA,
              ),
            }))
          : [
              {
                label: "Bez dat",
                value: 1,
                resolvedColor: theme.surfaceActive,
              },
            ];

      return {
        type: "doughnut",
        plugins: [growNewArcsPlugin],
        data: {
          labels: safeSegments.map((segment) => segment.label),
          datasets: [
            {
              data: safeSegments.map((segment) => segment.value),
              backgroundColor: safeSegments.map(
                (segment) => segment.resolvedColor,
              ),
              borderWidth: 0,
              spacing: 0,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout,
          // Při načtení bez „roztočení“ od nuly; změny dat animujeme dál.
          animation: { animateRotate: false },
          interaction: { mode: "nearest", intersect: true },
          ...(onSegmentClick && total > 0
            ? {
                onClick: (_event, elements) => {
                  const element = elements[0];

                  if (element) {
                    onSegmentClick(element.index);
                  }
                },
                onHover: (event, elements) => {
                  const target = event.native?.target;

                  if (target instanceof HTMLElement) {
                    target.style.cursor = elements.length
                      ? "pointer"
                      : "default";
                  }
                },
              }
            : {}),
          plugins: {
            legend: { display: false },
            tooltip: {
              // Bez dat bublina nezobrazuje hodnotu, jen popisek.
              filter: () => total > 0,
              callbacks: {
                label: (context) => {
                  const label = context.label ?? "";
                  const value = Number(context.raw ?? 0);

                  return tooltipValueFormatter
                    ? `${label}: ${tooltipValueFormatter(value, context.dataIndex)}`
                    : `${label}: ${value}`;
                },
              },
            },
          },
        },
      };
    },
    [normalizedSegments, cutout, tooltipValueFormatter, onSegmentClick],
  );

  return (
    <ChartCanvas
      createConfig={createConfig}
      ariaLabel={ariaLabel}
      className={className}
    />
  );
}
