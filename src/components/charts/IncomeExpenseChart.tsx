"use client";

import { useCallback, type ReactNode } from "react";
import type { ChartConfiguration } from "chart.js";

import { TEXT } from "@/components/ui/typography";
import { dimChartColor } from "@/lib/charts/chart-colors";
import { moneyChartOptions } from "@/lib/charts/money-chart-options";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import { cn } from "@/lib/utils";
import type { ChartThemeColors } from "@/styles/chart-theme";

import ChartCanvas from "./ChartCanvas";

registerTrendChart();

export interface IncomeExpensePoint {
  // Popisek pod sloupcem (měsíc nebo rok) a nadpis jeho bubliny.
  label: string;
  tooltipTitle?: string;
  income: number;
  expenses: number;
  balance: number;
}

/**
 * Vykreslí legendu a graf příjmů a výdajů jako sloupců a bilance jako
 * čáry. Vybraný sloupec zvýrazní, ostatní ztlumí; klik na sloupec předá
 * jeho pořadí.
 *
 * `points`, `onSelect` a `canSelect` musí volající držet stabilní
 * (`useMemo`, `useCallback`), jinak by se graf aktualizoval při každém
 * vykreslení.
 */
export default function IncomeExpenseChart({
  points,
  selectedIndex,
  onSelect,
  canSelect,
  ariaLabel,
  legendAddon,
  emptyState,
  canvasClassName,
  maxBarThickness,
}: {
  points: IncomeExpensePoint[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  canSelect?: (index: number) => boolean;
  ariaLabel: string;

  // Prvek vpravo od legendy, např. odkaz na Historii.
  legendAddon?: ReactNode;

  // Ukáže se místo grafu, když za období nejsou data.
  emptyState?: ReactNode;
  canvasClassName?: string;
  maxBarThickness: number;
}) {
  const createConfig = useCallback(
    (theme: ChartThemeColors): ChartConfiguration<"bar" | "line"> => {
      const barColors = (color: string) =>
        points.map((_, index) => dimChartColor(color, index !== selectedIndex));

      return {
        type: "bar",
        data: {
          labels: points.map((point) => point.label),
          datasets: [
            {
              type: "bar",
              label: "Příjmy",
              data: points.map((point) => point.income),
              backgroundColor: barColors(theme.success),
              maxBarThickness,
              order: 2,
            },
            {
              type: "bar",
              label: "Výdaje",
              data: points.map((point) => point.expenses),
              backgroundColor: barColors(theme.primary),
              maxBarThickness,
              order: 2,
            },
            {
              type: "line",
              label: "Bilance",
              data: points.map((point) => point.balance),
              borderColor: theme.foreground,
              backgroundColor: theme.foreground,
              borderWidth: 2,
              pointRadius: 3,
              // Plynulá čára, která mezi body nepřestřelí, např. pod nulu.
              cubicInterpolationMode: "monotone",
              // Nižší `order` kreslí čáru nad sloupce.
              order: 1,
            },
          ],
        },
        options: moneyChartOptions<"bar" | "line">(theme, {
          tooltipTitle: (index) =>
            points[index].tooltipTitle ?? points[index].label,
          onSelect: ({ index }) => onSelect(index),
          canSelect,
        }),
      };
    },
    [points, selectedIndex, onSelect, canSelect, maxBarThickness],
  );

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <ul className={cn(TEXT.caption, "flex flex-wrap gap-x-4 gap-y-1")}>
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full bg-success"
            />
            Příjmy
          </li>
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full bg-primary"
            />
            Výdaje
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-0.5 w-4 bg-foreground" />
            Bilance
          </li>
        </ul>

        {legendAddon}
      </div>

      {emptyState ?? (
        <ChartCanvas
          ariaLabel={ariaLabel}
          className={cn("mt-3 flex-1", canvasClassName)}
          createConfig={createConfig}
        />
      )}
    </>
  );
}
