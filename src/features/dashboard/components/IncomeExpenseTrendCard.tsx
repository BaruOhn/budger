"use client";

import { useCallback, useMemo, useState, type ComponentProps } from "react";
import type { ChartConfiguration } from "chart.js";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import ChartCanvas from "@/components/charts/ChartCanvas";
import TrendPeriodControl from "@/components/charts/TrendPeriodControl";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { TEXT } from "@/components/ui/typography";
import {
  useMonthNavigation,
  type SearchParamsSnapshot,
} from "@/components/ui/use-month-navigation";
import { dimChartColor } from "@/lib/charts/chart-colors";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import {
  getEffectiveTrendMonthCount,
  type TrendMonthCount,
} from "@/lib/charts/trend-period";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
} from "@/lib/formatters";
import { formatMonthName } from "@/lib/month-format";
import { EARLIEST_HISTORY_MONTH, type MonthKey } from "@/lib/month-period";
import type { MonthTotals } from "@/lib/month-totals";
import { cn } from "@/lib/utils";

import { DASHBOARD_SMALL_LINK_CLASS } from "./card-link";

registerTrendChart();

type TrendChartType = "bar" | "line";

/**
 * Vykreslí kartu Příjmy a výdaje: sloupce po měsících, čáru bilance
 * a přepínač období. Klik na sloupec přepne Přehled na daný měsíc.
 */
export default function IncomeExpenseTrendCard({
  walletId,
  months,
  selectedMonth,
  searchParams,
}: {
  walletId: string;

  // 12 měsíců osy grafu od nejstaršího.
  months: MonthTotals[];
  selectedMonth: MonthKey;
  searchParams: SearchParamsSnapshot;
}) {
  // Volbu uživatele po prvním vykreslení už neměníme.
  const [monthCount, setMonthCount] = useState<TrendMonthCount>(() =>
    getEffectiveTrendMonthCount(months, selectedMonth, 6),
  );
  const { navigateToMonth } = useMonthNavigation(selectedMonth, searchParams);
  const visibleMonths = useMemo(
    () => months.slice(-monthCount),
    [months, monthCount],
  );
  const hasData = visibleMonths.some(
    (month) => month.income > 0 || month.expenses > 0,
  );

  const createConfig = useCallback(
    (
      theme: Parameters<
        ComponentProps<typeof ChartCanvas<TrendChartType>>["createConfig"]
      >[0],
    ): ChartConfiguration<TrendChartType> => {
      const isDimmed = (index: number) =>
        visibleMonths[index].month !== selectedMonth;

      // Měsíc před podporovanou historií by výběr měsíce odmítl.
      const canOpen = (index: number) =>
        visibleMonths[index]?.month >= EARLIEST_HISTORY_MONTH;

      return {
        type: "bar",
        data: {
          labels: visibleMonths.map((month) =>
            formatMonthName(month.month, { month: "short" }),
          ),
          datasets: [
            {
              type: "bar",
              label: "Příjmy",
              data: visibleMonths.map((month) => month.income),
              backgroundColor: visibleMonths.map((_, index) =>
                dimChartColor(theme.success, isDimmed(index)),
              ),
              maxBarThickness: 28,
              order: 2,
            },
            {
              type: "bar",
              label: "Výdaje",
              data: visibleMonths.map((month) => month.expenses),
              backgroundColor: visibleMonths.map((_, index) =>
                dimChartColor(theme.primary, isDimmed(index)),
              ),
              maxBarThickness: 28,
              order: 2,
            },
            {
              type: "line",
              label: "Bilance",
              data: visibleMonths.map((month) => month.balance),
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
                title: (items) =>
                  capitalizeFirstLetter(
                    formatMonthName(visibleMonths[items[0].dataIndex].month, {
                      month: "long",
                      year: "numeric",
                    }),
                  ),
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
            const index = elements[0]?.index;

            if (index !== undefined && canOpen(index)) {
              navigateToMonth(visibleMonths[index].month);
            }
          },
          onHover: (event, elements) => {
            const target = event.native?.target as HTMLElement | undefined;
            const index = elements[0]?.index;

            if (target) {
              target.style.cursor =
                index !== undefined && canOpen(index) ? "pointer" : "default";
            }
          },
        },
      };
    },
    [visibleMonths, selectedMonth, navigateToMonth],
  );

  return (
    // Karta je stejně vysoká jako Bilance měsíce vedle ní, graf vyplní zbytek.
    <Card className="@container flex flex-col">
      {/*
       * Přepínač je vyšší než řádek nadpisu, `-mt-3` ho srovná s nadpisem
       * na jednu osu jako šipku v Bilanci. Vedle sebe potřebují 21 rem,
       * na užší kartě dáme přepínač záměrně na vlastní řádek.
       */}
      <div className="flex flex-col items-start gap-3 @[21rem]:flex-row @[21rem]:justify-between @[21rem]:gap-4">
        <p className={TEXT.label}>Příjmy a výdaje</p>

        <TrendPeriodControl
          ariaLabel="Období grafu"
          value={monthCount}
          onChange={setMonthCount}
          className="@[21rem]:-mt-3"
        />
      </div>

      {/* Graf ukazuje nejvýš 12 měsíců, starší data a porovnání let jsou v Historii. */}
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

        <Link
          href={`/${walletId}/historie`}
          className={DASHBOARD_SMALL_LINK_CLASS}
        >
          Celá historie
          <ChevronRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {hasData ? (
        /*
         * Od 21 rem je hlavička na jednom řádku a karta by byla nižší než
         * Bilance měsíce, vyšší graf ji dorovná. Plátno vyjmeme z toku
         * (`absolute`), jinak by jeho stará výška držela kartu roztaženou
         * i po zúžení okna.
         */
        <ChartCanvas
          ariaLabel={`Příjmy, výdaje a bilance za posledních ${monthCount} měsíců. Kliknutím na sloupec zobrazíš daný měsíc.`}
          className="mt-3 min-h-44 flex-1 @[21rem]:min-h-58.5 [&>canvas]:absolute"
          createConfig={createConfig}
        />
      ) : (
        <EmptyState
          className="mt-3 flex-1"
          description="Za zvolené období zatím nejsou žádné příjmy ani výdaje."
        />
      )}
    </Card>
  );
}
