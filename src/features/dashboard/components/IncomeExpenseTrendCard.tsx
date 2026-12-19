"use client";

import { useCallback, useMemo, useState } from "react";

import type { ChartConfiguration } from "chart.js";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import ChartCanvas from "@/components/charts/ChartCanvas";
import TrendPeriodControl from "@/features/dashboard/components/TrendPeriodControl";
import Card from "@/components/ui/Card";
import { TEXT } from "@/components/ui/typography";
import EmptyState from "@/components/ui/EmptyState";
import {
  useMonthNavigation,
  type SearchParamsSnapshot,
} from "@/components/ui/useMonthNavigation";
import {
  dimChartColor as dim,
  formatMonthKey as formatMonth,
} from "@/lib/charts/monthChartFormat";
import { registerTrendChart } from "@/lib/charts/registerTrendChart";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
} from "@/lib/formatters";
import { EARLIEST_HISTORY_MONTH, type MonthKey } from "@/lib/history/period";
import { cn } from "@/lib/utils";

import { DASHBOARD_SMALL_LINK_CLASS } from "./cardLink";

import {
  getEffectiveTrendMonthCount,
  type TrendMonth,
  type TrendMonthCount,
} from "../trend";

registerTrendChart();

type TrendChartType = "bar" | "line";

/**
 * Karta „Příjmy a výdaje“ (rozhodnutí 18): sloupce příjmů a výdajů
 * po měsících, čára bilance a přepínač 6 / 12 měsíců. Osa končí
 * aktuálním měsícem (u měsíce staršího než 12 měsíců vybraným měsícem,
 * H4); kliknutím na sloupec se Přehled přepne na daný měsíc.
 */
export function IncomeExpenseTrendCard({
  walletId,
  months,
  selectedMonth,
  searchParams,
}: {
  // Pro odkaz „Celá historie“.
  walletId: string;

  // Posledních 12 měsíců končících aktuálním měsícem.
  months: TrendMonth[];
  selectedMonth: MonthKey;

  searchParams: SearchParamsSnapshot;
}) {
  /*
   * Výchozí období je 6 měsíců, kromě případu, kdy vybraný měsíc
   * (např. otevřený výběrem měsíce) je starší – pak 12, aby bylo
   * jeho zvýraznění vidět. Dál už platí volba uživatele.
   */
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
        React.ComponentProps<typeof ChartCanvas<TrendChartType>>["createConfig"]
      >[0],
    ): ChartConfiguration<TrendChartType> => {
      const isDimmed = (index: number) =>
        visibleMonths[index].month !== selectedMonth;

      const openMonth = (index: number) => {
        const month = visibleMonths[index]?.month;

        if (month && month >= EARLIEST_HISTORY_MONTH) {
          navigateToMonth(month);
        }
      };

      return {
        type: "bar",
        data: {
          labels: visibleMonths.map((month) =>
            formatMonth(month.month, { month: "short" }),
          ),
          datasets: [
            {
              type: "bar",
              label: "Příjmy",
              data: visibleMonths.map((month) => month.income),
              backgroundColor: visibleMonths.map((_, index) =>
                dim(theme.success, isDimmed(index)),
              ),
              borderRadius: 6,
              maxBarThickness: 28,
              order: 2,
            },
            {
              type: "bar",
              label: "Výdaje",
              data: visibleMonths.map((month) => month.expenses),
              backgroundColor: visibleMonths.map((_, index) =>
                dim(theme.primary, isDimmed(index)),
              ),
              borderRadius: 6,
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
              // Plynulá čára, která mezi body nepřestřelí (např. pod nulu).
              cubicInterpolationMode: "monotone",
              // Čára je nad sloupci.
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
                    formatMonth(visibleMonths[items[0].dataIndex].month, {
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
                // Osa bez haléřů – zaokrouhlené značky, ne částky.
                callback: (value) => formatAxisCurrency(Number(value)),
              },
            },
          },
          onClick: (_event, elements) => {
            if (elements.length > 0) {
              openMonth(elements[0].index);
            }
          },
          onHover: (event, elements) => {
            const target = event.native?.target as HTMLElement | undefined;

            if (target) {
              target.style.cursor =
                elements.length > 0 &&
                visibleMonths[elements[0].index].month >= EARLIEST_HISTORY_MONTH
                  ? "pointer"
                  : "default";
            }
          },
        },
      };
    },
    [visibleMonths, selectedMonth, navigateToMonth],
  );

  return (
    // Karta je stejně vysoká jako Bilance vedle ní, graf vyplní zbytek.
    <Card className="@container flex flex-col">
      {/*
       * Nadpis nahoře jako v kartě Bilance (items-start); přepínač je
       * vyšší než řádek nadpisu, proto je posunutý nahoru (-mt-3, stejně
       * jako šipka v Bilanci), aby byl s nadpisem na jedné ose.
       *
       * Nadpis a přepínač potřebují vedle sebe 332 px. Ve dvou sloupcích
       * Přehledu je karta vždy dost široká (zlom Přehledu je nastavený
       * tak, aby se karty raději zalomily pod sebe). Užší je jen na
       * mobilu – tam je přepínač záměrně na vlastním řádku, ne nahodile
       * zalomený o pár pixelů (FE-1). Řídí se šířkou karty (`@container`).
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

      {/*
       * Legenda a vpravo odkaz na stránku Historie (rozhodnutí 33) –
       * graf ukazuje nejvýš 12 měsíců, starší data a porovnání let jsou
       * tam.
       */}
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
        // Od 21 rem je hlavička na jednom řádku a karta by byla nižší –
        // vyšší graf ji dorovná na výšku vedlejší Bilance měsíce.
        // Plátno je mimo tok (`absolute`): jinak by jeho stará výška držela
        // kartu roztaženou i po zúžení okna.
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
