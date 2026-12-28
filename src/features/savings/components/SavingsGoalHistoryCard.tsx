"use client";

import { useCallback, useMemo, useState } from "react";
import type { ChartConfiguration } from "chart.js";

import ChartCanvas from "@/components/charts/ChartCanvas";
import ChartLegend, { LegendItem } from "@/components/charts/ChartLegend";
import TrendPeriodControl from "@/components/charts/TrendPeriodControl";
import Card from "@/components/ui/Card";
import { TEXT } from "@/components/ui/typography";
import { moneyChartOptions } from "@/lib/charts/money-chart-options";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import type { TrendMonthCount } from "@/lib/charts/trend-period";
import { chartDisplayColor } from "@/lib/display-color";
import { capitalizeFirstLetter, formatCurrency } from "@/lib/formatters";
import { formatMonthName, formatMonthYear } from "@/lib/month-format";
import type { ChartThemeColors } from "@/styles/chart-theme";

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
    (theme: ChartThemeColors): ChartConfiguration<HistoryChartType> => ({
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
      options: moneyChartOptions<"bar" | "line">(theme, {
        tooltipTitle: (index) =>
          capitalizeFirstLetter(formatMonthYear(visible[index].month)),
        tooltip: {
          /*
           * Bublina by řadila podle `order` a čáru cíle dala první. Hlavní
           * údaj je ale naspořená částka, proto ji řadíme nahoru.
           */
          itemSort: (a, b) => a.datasetIndex - b.datasetIndex,
          callbacks: {
            label: (item) =>
              item.dataset.label === "Cíl"
                ? `Cíl: ${formatCurrency(targetAmount)}`
                : `Naspořeno na konci měsíce: ${formatCurrency(Number(item.raw))}`,
          },
        },
        yAxis: {
          beginAtZero: true,
          // Nad čárou cíle necháme trochu místa, aby nesplývala s okrajem.
          suggestedMax: targetAmount * 1.1,
        },
      }),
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

      <ChartLegend className="mt-3">
        <LegendItem color={color}>Naspořeno na konci měsíce</LegendItem>
        <LegendItem marker="dashed" markerClassName="border-foreground-muted">
          Cíl {formatCurrency(targetAmount)}
        </LegendItem>
      </ChartLegend>

      <ChartCanvas
        ariaLabel={`Naspořeno na konci měsíce za posledních ${monthCount} měsíců, naposledy ${formatCurrency(last?.saved ?? 0)} z cíle ${formatCurrency(targetAmount)}.`}
        className="mt-3 h-56"
        createConfig={createConfig}
      />
    </Card>
  );
}
