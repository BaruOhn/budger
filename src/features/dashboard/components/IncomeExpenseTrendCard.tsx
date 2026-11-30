"use client";

import { useCallback, useMemo, useState } from "react";

import type { ChartConfiguration } from "chart.js";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card from "@/components/ui/Card";
import {
  useMonthNavigation,
  type SearchParamsSnapshot,
} from "@/components/ui/useMonthNavigation";
import { registerTrendChart } from "@/lib/charts/registerTrendChart";
import { capitalizeFirstLetter, formatCurrency } from "@/lib/formatters";
import type { MonthKey } from "@/lib/history/period";
import { cn } from "@/lib/utils";

import {
  TREND_MONTH_OPTIONS,
  getEffectiveTrendMonthCount,
  monthKeyToUtcStart,
  type TrendMonth,
  type TrendMonthCount,
} from "../trend";

registerTrendChart();

type TrendChartType = "bar" | "line";

// Ostatní měsíce jsou ztlumené, vybraný je v plné barvě (alfa 66 ≈ 40 %).
function dim(color: string, dimmed: boolean): string {
  return dimmed && /^#[0-9a-f]{6}$/i.test(color) ? `${color}66` : color;
}

function formatMonth(key: MonthKey, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("cs-CZ", { ...options, timeZone: "UTC" })
    .format(monthKeyToUtcStart(key))
    .replace(".", "");
}

/**
 * Karta „Příjmy a výdaje“ (rozhodnutí 18): sloupce příjmů a výdajů
 * po měsících, čára bilance a přepínač 6 / 12 měsíců. Osa vždy končí
 * aktuálním měsícem; kliknutím na sloupec se Přehled přepne na daný
 * měsíc a v grafu se jen přesune zvýraznění.
 */
export function IncomeExpenseTrendCard({
  months,
  selectedMonth,
  availableMonths,
  searchParams,
}: {
  // Posledních 12 měsíců končících aktuálním měsícem.
  months: TrendMonth[];
  selectedMonth: MonthKey;

  // Měsíce, na které jde Přehled přepnout (historie je omezená, FE-3).
  availableMonths: readonly MonthKey[];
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

        if (month && availableMonths.includes(month)) {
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
                callback: (value) => formatCurrency(Number(value)),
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
                availableMonths.includes(visibleMonths[elements[0].index].month)
                  ? "pointer"
                  : "default";
            }
          },
        },
      };
    },
    [visibleMonths, selectedMonth, availableMonths, navigateToMonth],
  );

  return (
    // Karta je stejně vysoká jako Bilance vedle ní, graf vyplní zbytek.
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
          Příjmy a výdaje
        </p>

        <div
          role="group"
          aria-label="Období grafu"
          className="flex rounded-full bg-surface-subtle p-1"
        >
          {TREND_MONTH_OPTIONS.map((count) => (
            <button
              key={count}
              type="button"
              aria-pressed={monthCount === count}
              onClick={() => setMonthCount(count)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-bold transition-colors",
                monthCount === count
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-foreground-muted hover:text-foreground",
              )}
            >
              {count} měsíců
            </button>
          ))}
        </div>
      </div>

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

      {hasData ? (
        <ChartCanvas
          ariaLabel={`Příjmy, výdaje a bilance za posledních ${monthCount} měsíců. Kliknutím na sloupec zobrazíte daný měsíc.`}
          className="mt-3 min-h-44 flex-1"
          createConfig={createConfig}
        />
      ) : (
        <p className="mt-3 flex flex-1 items-center justify-center rounded-3xl bg-surface-subtle px-5 py-10 text-center text-sm font-medium text-foreground-muted">
          Za zvolené období zatím nejsou žádné příjmy ani výdaje.
        </p>
      )}
    </Card>
  );
}
