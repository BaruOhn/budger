"use client";

import { useCallback, useMemo, useState } from "react";

import type { ChartConfiguration } from "chart.js";

import ChartCanvas from "@/components/charts/ChartCanvas";
import TrendPeriodControl from "@/features/dashboard/components/TrendPeriodControl";
import { type TrendMonthCount } from "@/features/dashboard/trend";
import { formatMonthKey } from "@/lib/charts/monthChartFormat";
import { registerTrendChart } from "@/lib/charts/registerTrendChart";
import { chartDisplayColor, displayColor } from "@/lib/displayColor";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
} from "@/lib/formatters";
import Card from "@/components/ui/Card";

import type { GoalHistoryMonth } from "../goalHistory";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

registerTrendChart();

type HistoryChartType = "bar" | "line";

/**
 * Karta „Vývoj“ v detailu cíle (rozhodnutí 18 a 23, krok S2): sloupce
 * = naspořeno na konci měsíce v barvě cíle, přerušovaná čára = cílová
 * částka. Kruh nahoře říká, kde cíl je; graf, jak rychle se tam dostal.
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
        React.ComponentProps<
          typeof ChartCanvas<HistoryChartType>
        >["createConfig"]
      >[0],
    ): ChartConfiguration<HistoryChartType> => ({
      type: "bar",
      data: {
        labels: visible.map((month) =>
          formatMonthKey(month.month, { month: "short" }),
        ),
        datasets: [
          {
            type: "bar",
            label: "Naspořeno",
            data: visible.map((month) => month.saved),
            backgroundColor: chartDisplayColor(color, theme.isLight),
            borderRadius: 6,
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
            // Nižší `order` se kreslí navrch – čára cíle přes sloupce.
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
             * Bublina by řadila podle `order` (čára cíle první);
             * naspořená částka je hlavní údaj, proto jde nahoru.
             */
            itemSort: (a, b) => a.datasetIndex - b.datasetIndex,
            callbacks: {
              title: (items) =>
                capitalizeFirstLetter(
                  formatMonthKey(visible[items[0].dataIndex].month, {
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
            // Trochu místa nad čárou cíle, aby nesplývala s okrajem.
            suggestedMax: targetAmount * 1.1,
            grid: { color: theme.border },
            border: { display: false },
            ticks: {
              color: theme.foregroundMuted,
              maxTicksLimit: 5,
              // Osa bez haléřů – zaokrouhlené značky, ne částky.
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
    // Sahá k pravému okraji stránky jako ostatní karty a seznamy.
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
