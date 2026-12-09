"use client";

import { useCallback } from "react";

import { useRouter } from "next/navigation";

import type { ChartConfiguration } from "chart.js";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { dimChartColor } from "@/lib/charts/monthChartFormat";
import { registerTrendChart } from "@/lib/charts/registerTrendChart";
import { formatAxisCurrency, formatCurrency } from "@/lib/formatters";

import {
  HISTORY_COMPARE_PARAM,
  HISTORY_YEAR_PARAM,
  NO_COMPARE_VALUE,
  type YearTotals,
} from "../yearSummary";

registerTrendChart();

type YearsChartType = "bar" | "line";

/**
 * Napříč lety (H3, rozhodnutí 33): příjmy a výdaje každého roku jako
 * sloupce, bilance jako čára – stejný vzhled jako karta Příjmy a výdaje
 * na Přehledu. Vybraný rok je zvýrazněný, ostatní tlumené; klik na rok
 * ho vybere (porovnávaný rok zůstane, pokud to není tentýž).
 */
export default function YearsTrendCard({
  walletId,
  yearTotals,
  year,
  compareYear,
}: {
  walletId: string;
  yearTotals: YearTotals[];
  year: number;
  compareYear: number | null;
}) {
  const router = useRouter();

  const openYear = useCallback(
    (nextYear: number) => {
      const params = new URLSearchParams({
        [HISTORY_YEAR_PARAM]: String(nextYear),
      });

      // Porovnání se stejným rokem nedává smysl – pak výchozí porovnání.
      if (compareYear !== nextYear) {
        params.set(
          HISTORY_COMPARE_PARAM,
          compareYear === null ? NO_COMPARE_VALUE : String(compareYear),
        );
      }

      router.push(`/${walletId}/historie?${params.toString()}`);
    },
    [compareYear, router, walletId],
  );

  const createConfig = useCallback(
    (
      theme: Parameters<
        React.ComponentProps<typeof ChartCanvas<YearsChartType>>["createConfig"]
      >[0],
    ): ChartConfiguration<YearsChartType> => {
      const isDimmed = (index: number) => yearTotals[index].year !== year;

      return {
        type: "bar",
        data: {
          labels: yearTotals.map((totals) => String(totals.year)),
          datasets: [
            {
              type: "bar",
              label: "Příjmy",
              data: yearTotals.map((totals) => totals.income),
              backgroundColor: yearTotals.map((_, index) =>
                dimChartColor(theme.success, isDimmed(index)),
              ),
              borderRadius: 6,
              maxBarThickness: 36,
              order: 2,
            },
            {
              type: "bar",
              label: "Výdaje",
              data: yearTotals.map((totals) => totals.expenses),
              backgroundColor: yearTotals.map((_, index) =>
                dimChartColor(theme.primary, isDimmed(index)),
              ),
              borderRadius: 6,
              maxBarThickness: 36,
              order: 2,
            },
            {
              type: "line",
              label: "Bilance",
              data: yearTotals.map((totals) => totals.balance),
              borderColor: theme.foreground,
              backgroundColor: theme.foreground,
              borderWidth: 2,
              pointRadius: 3,
              cubicInterpolationMode: "monotone",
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
              callbacks: {
                label: (item) =>
                  `${item.dataset.label}: ${formatCurrency(Number(item.raw))}`,
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: theme.foregroundMuted },
            },
            y: {
              grid: { color: theme.border },
              border: { display: false },
              ticks: {
                color: theme.foregroundMuted,
                maxTicksLimit: 5,
                callback: (value) => formatAxisCurrency(Number(value)),
              },
            },
          },
          onClick: (_event, elements) => {
            const totals = elements[0] && yearTotals[elements[0].index];

            if (totals) {
              openYear(totals.year);
            }
          },
          onHover: (event, elements) => {
            const target = event.native?.target as HTMLElement | undefined;

            if (target) {
              target.style.cursor = elements.length > 0 ? "pointer" : "default";
            }
          },
        },
      };
    },
    [yearTotals, year, openYear],
  );

  return (
    <Card className="flex flex-col">
      <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
        Napříč lety
      </p>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-foreground-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-full bg-success" />
          Příjmy
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-full bg-primary" />
          Výdaje
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0.5 w-4 bg-foreground" />
          Bilance
        </li>
      </ul>

      {yearTotals.length > 0 ? (
        <ChartCanvas
          ariaLabel={`Příjmy, výdaje a bilance po letech ${yearTotals[0].year}–${yearTotals.at(-1)!.year}. Kliknutím na rok ho vybereš.`}
          className="mt-3 min-h-64 flex-1"
          createConfig={createConfig}
        />
      ) : (
        <EmptyState
          className="mt-3 flex-1"
          description="Zatím tu nejsou žádné příjmy ani výdaje."
        />
      )}
    </Card>
  );
}
