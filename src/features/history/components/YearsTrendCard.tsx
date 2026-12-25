"use client";

import { useCallback, type ComponentProps } from "react";
import type { ChartConfiguration } from "chart.js";
import { useRouter } from "next/navigation";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { TEXT } from "@/components/ui/typography";
import { dimChartColor } from "@/lib/charts/chart-colors";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import { formatAxisCurrency, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { buildHistoryHref, type YearTotals } from "../year-summary";

registerTrendChart();

type YearsChartType = "bar" | "line";

/**
 * Vykreslí graf Napříč lety: příjmy a výdaje každého roku jako sloupce
 * a bilanci jako čáru, stejně jako karta Příjmy a výdaje na Přehledu.
 * Klik na rok ho vybere a porovnávaný rok nechá.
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
    (nextYear: number) =>
      router.push(buildHistoryHref(walletId, nextYear, compareYear)),
    [compareYear, router, walletId],
  );

  const createConfig = useCallback(
    (
      theme: Parameters<
        ComponentProps<typeof ChartCanvas<YearsChartType>>["createConfig"]
      >[0],
    ): ChartConfiguration<YearsChartType> => {
      // Vybraný rok zvýrazníme, ostatní ztlumíme.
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

              // Plynulá čára, která mezi body nepřestřelí, např. pod nulu.
              cubicInterpolationMode: "monotone",

              // Nižší `order` kreslí čáru nad sloupce.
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

                // Haléře na ose neukazujeme, značky jsou zaokrouhlené.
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
      <p className={TEXT.label}>Napříč lety</p>

      <ul className={cn(TEXT.caption, "mt-3 flex flex-wrap gap-x-4 gap-y-1")}>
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
