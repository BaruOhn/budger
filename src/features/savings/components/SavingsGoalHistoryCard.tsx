"use client";

import { useCallback, useMemo, useState, type ComponentProps } from "react";
import type { ChartConfiguration } from "chart.js";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card from "@/components/ui/Card";
import { TEXT } from "@/components/ui/typography";
import TrendPeriodControl from "@/features/dashboard/components/TrendPeriodControl";
import type { TrendMonthCount } from "@/features/dashboard/trend";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import { chartDisplayColor, displayColor } from "@/lib/display-color";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
} from "@/lib/formatters";
import { formatMonthName } from "@/lib/month-format";
import { cn } from "@/lib/utils";

import type { GoalHistoryMonth } from "../goal-history";

registerTrendChart();

type HistoryChartType = "bar" | "line";

/**
 * Vykreslí graf Vývoj v detailu cíle: sloupce v barvě cíle ukazují
 * naspořeno na konci měsíce, přerušovaná čára cílovou částku. Kruh nad
 * ním říká, kde cíl je, graf, jak rychle se tam dostal.
 */
export default function SavingsGoalHistoryCard({
  history,
  targetAmount,
  color,
}: {
  history: GoalHistoryMonth[];
  targetAmount: number;
  color: string;
}) {
  // Výchozí kratší období jako u ostatních grafů po měsících.
  const [monthCount, setMonthCount] = useState<TrendMonthCount>(6);

  const visible = useMemo(
    () => history.slice(-monthCount),
    [history, monthCount],
  );

  const createConfig = useCallback(
    (
      theme: Parameters<
        ComponentProps<typeof ChartCanvas<HistoryChartType>>["createConfig"]
      >[0],
    ): ChartConfiguration<HistoryChartType> => ({
      type: "bar",
      data: {
        labels: visible.map((month) =>
          formatMonthName(month.month, { month: "short" }),
        ),
        datasets: [
          {
            type: "bar",
            label: "Naspořeno",
            data: visible.map((month) => month.saved),
            backgroundColor: chartDisplayColor(color, theme.isLight),
            maxBarThickness: 28,
            order: 2,
          },
          {
            type: "line",
            label: "Cíl",
            data: visible.map(() => targetAmount),
            borderColor: theme.foregroundMuted,
            backgroundColor: theme.foregroundMuted,
            borderWidth: 2,
            borderDash: [6, 6],
            pointRadius: 0,
            pointHoverRadius: 0,
            // Čáře cíle dáme nižší `order`, aby se kreslila přes sloupce.
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            /*
             * Bublina by řadila podle `order` a čáru cíle dala první. Hlavní
             * údaj je ale naspořená částka, proto ji řadíme nahoru.
             */
            itemSort: (a, b) => a.datasetIndex - b.datasetIndex,
            callbacks: {
              title: (items) =>
                capitalizeFirstLetter(
                  formatMonthName(visible[items[0].dataIndex].month, {
                    month: "long",
                    year: "numeric",
                  }),
                ),
              label: (item) =>
                item.dataset.label === "Cíl"
                  ? `Cíl: ${formatCurrency(targetAmount)}`
                  : `Naspořeno na konci měsíce: ${formatCurrency(Number(item.raw))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: theme.foregroundMuted },
          },
          y: {
            beginAtZero: true,
            // Nad čárou cíle necháme trochu místa, aby nesplývala s okrajem.
            suggestedMax: targetAmount * 1.1,
            grid: { color: theme.border },
            border: { display: false },
            ticks: {
              color: theme.foregroundMuted,
              maxTicksLimit: 5,
              // Haléře na ose neukazujeme, značky jsou zaokrouhlené.
              callback: (value) => formatAxisCurrency(Number(value)),
            },
          },
        },
      },
    }),
    [visible, targetAmount, color],
  );

  const last = visible.at(-1);

  return (
    <Card edge="bleed">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={TEXT.heading}>Vývoj</h2>

        <TrendPeriodControl
          ariaLabel="Období grafu vývoje"
          value={monthCount}
          onChange={setMonthCount}
        />
      </div>

      <ul className={cn(TEXT.caption, "mt-3 flex flex-wrap gap-x-4 gap-y-1")}>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 rounded-full"
            style={{ backgroundColor: displayColor(color) }}
          />
          Naspořeno na konci měsíce
        </li>

        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-4 border-t-2 border-dashed border-foreground-muted"
          />
          Cíl {formatCurrency(targetAmount)}
        </li>
      </ul>

      <ChartCanvas
        ariaLabel={`Naspořeno na konci měsíce za posledních ${monthCount} měsíců, naposledy ${formatCurrency(last?.saved ?? 0)} z cíle ${formatCurrency(targetAmount)}.`}
        className="mt-3 h-56"
        createConfig={createConfig}
      />
    </Card>
  );
}
