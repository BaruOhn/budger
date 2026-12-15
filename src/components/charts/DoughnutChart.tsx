"use client";

import { useCallback, useMemo } from "react";

import type { ArcElement, Chart, ChartConfiguration, Plugin } from "chart.js";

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

  /**
   * Ztlumená výseč (např. kategorie mimo aktuální výběr).
   */
  dimmed?: boolean;
}

/*
 * Ztlumení výseče průhledností. Canvas potřebuje konkrétní barvu,
 * proto se k hex barvě (#RRGGBB) přidá alfa kanál (4D ≈ 30 %).
 */
function withDimming(color: string, dimmed: boolean | undefined): string {
  return dimmed && /^#[0-9a-f]{6}$/i.test(color) ? `${color}4D` : color;
}

/*
 * Konec prstence: graf začíná nahoře (−90°) a jde po směru hodinových
 * ručiček celý kruh, takže končí opět nahoře, o 360° dál.
 */
const RING_END_ANGLE = -Math.PI / 2 + 2 * Math.PI;

// Grafy a výseče, které už byly aspoň jednou vykreslené.
const settledCharts = new WeakSet<Chart<"doughnut">>();
const settledArcs = new WeakSet<ArcElement>();

/*
 * Nové výseče se otevřou z konce prstence.
 *
 * Když má nový měsíc víc kategorií než předchozí, Chart.js přidá
 * výseče a jejich výchozí polohu spočítá z nových částek, ale ještě ze
 * starého součtu. U měsíce s málo výdaji (např. začátek měsíce) tak
 * výseč začínala i několik otáček za koncem kruhu a při animaci
 * „kroužila“ kolem grafu. Tady se nové výseče před animací nastaví na
 * nulovou šířku na konci prstence, odkud se plynule rozevřou.
 */
const growNewArcsPlugin: Plugin<"doughnut"> = {
  id: "budgerGrowNewArcs",

  beforeDatasetsUpdate(chart) {
    // První vykreslení zůstává beze změny – graf se ukáže hned hotový.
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

interface DoughnutChartProps {
  ariaLabel: string;
  segments: DoughnutChartSegment[];

  className?: string;

  cutout?: string | number;

  // Text hodnoty v bublině; `index` je pořadí výseče v poli `segments`.
  tooltipValueFormatter?: (value: number, index: number) => string;

  /**
   * Kliknutí na výseč (index v poli segments). Pro ovládání
   * klávesnicí má mít graf i klikatelnou legendu.
   */
  onSegmentClick?: (index: number) => void;
}

export default function DoughnutChart({
  ariaLabel,
  segments,

  className,

  cutout = "46%",

  tooltipValueFormatter,
  onSegmentClick,
}: DoughnutChartProps) {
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

      const safeSegments =
        total > 0
          ? normalizedSegments.map((segment, index) => ({
              ...segment,

              resolvedColor: withDimming(
                resolveChartColor(theme, {
                  color: segment.color,

                  themeColor: segment.themeColor,

                  fallbackIndex: index,
                }),
                segment.dimmed,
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

          /*
           * Graf se při načtení zobrazí rovnou hotový, bez úvodního
           * „roztočení“ od nuly. Změny dat a barev se animují dál.
           */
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

                // Ruka nad výsečí naznačí, že jde kliknout.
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
              backgroundColor: theme.surface,

              titleColor: theme.foreground,

              bodyColor: theme.foregroundMuted,

              borderColor: theme.border,

              borderWidth: 1,

              cornerRadius: 16,
              padding: 12,

              usePointStyle: true,
              boxPadding: 6,

              callbacks: {
                label: (context) => {
                  const label = context.label ?? "";

                  const value = Number(context.raw ?? 0);

                  if (tooltipValueFormatter) {
                    return `${label}: ${tooltipValueFormatter(value, context.dataIndex)}`;
                  }

                  return `${label}: ${value}`;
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
