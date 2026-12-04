"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { ChartConfiguration } from "chart.js";

import ChartCanvas from "@/components/charts/ChartCanvas";
import {
  useMonthNavigation,
  type SearchParamsSnapshot,
} from "@/components/ui/useMonthNavigation";
import {
  TREND_MAX_MONTHS,
  TREND_MONTH_OPTIONS,
  getEffectiveTrendMonthCount,
  getTrailingMonthKeys,
  type TrendMonthCount,
} from "@/features/dashboard/trend";
import { dimChartColor, formatMonthKey } from "@/lib/charts/monthChartFormat";
import { registerTrendChart } from "@/lib/charts/registerTrendChart";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
} from "@/lib/formatters";
import type { MonthKey } from "@/lib/history/period";
import { cn } from "@/lib/utils";
import { chartDisplayColor, displayColor } from "@/lib/displayColor";

import { loadCategoryTrend } from "../actions";
import type { CategoryTrend, CategoryTrendInput } from "../categoryTrend";
import type { TransactionType } from "../types";

registerTrendChart();

interface LoadResult {
  // Výběr, pro který výsledek platí (viz isLoading).
  key: string;
  trend: CategoryTrend | null;
  error: string | null;
}

/**
 * Útrata (nebo příjmy) vybraných kategorií po měsících (rozhodnutí 18).
 * Zobrazí se v kartě „Podle kategorií“ při výběru kategorie. Více
 * kategorií tvoří skládané sloupce v jejich barvách. Osa vždy končí
 * aktuálním měsícem, vybraný měsíc je zvýrazněný a kliknutím na
 * sloupec se stránka přepne na daný měsíc – jako na Přehledu.
 *
 * Součty závisí na vybraných kategoriích i štítcích, proto se
 * načítají ze serveru až při změně výběru (rozhodnuto 30. 11. 2026).
 */
export default function CategoryTrendChart({
  walletId,
  type,
  categoryIds,
  tagIds,
  selectedMonth,
  availableMonths,
  searchParams,
}: {
  walletId: string;
  type: TransactionType;
  categoryIds: string[];
  tagIds: string[];
  selectedMonth: MonthKey;

  // Od aktuálního měsíce do minulosti (historie je omezená, FE-3).
  availableMonths: readonly MonthKey[];
  searchParams: SearchParamsSnapshot;
}) {
  /*
   * Výběr převedený na text: na pořadí kliknutí nezáleží a efekt
   * níže se spustí jen při skutečné změně výběru, ne při každém
   * vykreslení s novým polem.
   */
  const requestKey = JSON.stringify({
    type,
    categoryIds: [...categoryIds].sort(),
    tagIds: [...tagIds].sort(),
  } satisfies CategoryTrendInput);

  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    // Odpověď na starší výběr (uživatel mezitím kliknul jinam) se zahodí.
    let isCurrent = true;

    const input = JSON.parse(requestKey) as CategoryTrendInput;

    loadCategoryTrend(walletId, input)
      .then((response) => {
        if (isCurrent) {
          setResult(
            response.ok
              ? { key: requestKey, trend: response.data, error: null }
              : { key: requestKey, trend: null, error: response.error },
          );
        }
      })
      .catch(() => {
        if (isCurrent) {
          setResult({
            key: requestKey,
            trend: null,
            error: "Graf se nepodařilo načíst. Zkus to prosím znovu.",
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [walletId, requestKey]);

  // Během načítání zůstane vidět předchozí graf, jen ztlumený.
  const isLoading = result?.key !== requestKey;

  const trend = result?.trend ?? null;

  /*
   * Výchozí období 6 měsíců, kromě staršího vybraného měsíce –
   * pak 12, aby bylo jeho zvýraznění vidět (jako na Přehledu).
   */
  const [monthCount, setMonthCount] = useState<TrendMonthCount>(() =>
    getEffectiveTrendMonthCount(
      getTrailingMonthKeys(
        availableMonths[0] ?? selectedMonth,
        TREND_MAX_MONTHS,
      ).map((month) => ({ month })),
      selectedMonth,
      6,
    ),
  );

  const { navigateToMonth } = useMonthNavigation(selectedMonth, searchParams);

  // Zobrazené období: posledních `monthCount` měsíců z načtených 12.
  const visible = useMemo(() => {
    if (!trend) {
      return null;
    }

    return {
      months: trend.months.slice(-monthCount),
      series: trend.series.map((series) => ({
        ...series,
        amounts: series.amounts.slice(-monthCount),
      })),
    };
  }, [trend, monthCount]);

  const hasData =
    visible?.series.some((series) =>
      series.amounts.some((amount) => amount > 0),
    ) ?? false;

  const isStacked = (visible?.series.length ?? 0) > 1;

  const createConfig = useCallback(
    (
      theme: Parameters<
        React.ComponentProps<typeof ChartCanvas<"bar">>["createConfig"]
      >[0],
    ): ChartConfiguration<"bar"> => {
      const months = visible?.months ?? [];

      const isDimmed = (index: number) => months[index] !== selectedMonth;

      return {
        type: "bar",
        data: {
          labels: months.map((month) =>
            formatMonthKey(month, { month: "short" }),
          ),
          datasets: (visible?.series ?? []).map((series) => ({
            label: series.name,
            data: series.amounts,
            backgroundColor: months.map((_, index) =>
              dimChartColor(
                chartDisplayColor(series.color, theme.isLight),
                isDimmed(index),
              ),
            ),
            borderRadius: 6,
            maxBarThickness: 28,
          })),
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              // U více kategorií jen ty, které v měsíci něco mají.
              filter: (item) => !isStacked || Number(item.raw) > 0,
              callbacks: {
                title: (items) =>
                  capitalizeFirstLetter(
                    formatMonthKey(months[items[0].dataIndex], {
                      month: "long",
                      year: "numeric",
                    }),
                  ),
                label: (item) =>
                  `${item.dataset.label}: ${formatCurrency(Number(item.raw))}`,
                footer: (items) =>
                  isStacked
                    ? `Celkem: ${formatCurrency(
                        items.reduce((sum, item) => sum + Number(item.raw), 0),
                      )}`
                    : "",
              },
            },
          },
          scales: {
            x: {
              stacked: true,
              grid: { display: false },
              ticks: { color: theme.foregroundMuted },
            },
            y: {
              stacked: true,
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
            const month = months[elements[0]?.index ?? -1];

            if (month && availableMonths.includes(month)) {
              navigateToMonth(month);
            }
          },
          onHover: (event, elements) => {
            const target = event.native?.target as HTMLElement | undefined;
            const month = months[elements[0]?.index ?? -1];

            if (target) {
              target.style.cursor =
                month && availableMonths.includes(month)
                  ? "pointer"
                  : "default";
            }
          },
        },
      };
    },
    [visible, isStacked, selectedMonth, availableMonths, navigateToMonth],
  );

  const title =
    visible && visible.series.length === 1
      ? `${visible.series[0].name} po měsících`
      : "Vybrané kategorie po měsících";

  const noDataMessage =
    type === "expense"
      ? `Za posledních ${monthCount} měsíců tu nejsou žádné výdaje.`
      : `Za posledních ${monthCount} měsíců tu nejsou žádné příjmy.`;

  return (
    <div className="mt-6 border-t border-border pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-black text-foreground">{title}</h3>

        <div
          role="group"
          aria-label="Období grafu kategorií"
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

      {isStacked && visible && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-foreground-muted">
          {visible.series.map((series) => (
            <li key={series.id} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-3 rounded-full"
                style={{ backgroundColor: displayColor(series.color) }}
              />
              {series.name}
            </li>
          ))}
        </ul>
      )}

      <div
        aria-busy={isLoading}
        className={cn(
          "mt-3 h-56 transition-opacity",
          isLoading && "opacity-50",
        )}
      >
        {result?.error && !isLoading ? (
          <p
            role="alert"
            className="flex h-full items-center justify-center rounded-3xl bg-danger-subtle px-5 text-center text-sm font-bold text-danger"
          >
            {result.error}
          </p>
        ) : !visible ? (
          // První načtení: místo grafu prázdná plocha stejné výšky.
          <div className="h-full animate-pulse rounded-3xl bg-surface-subtle" />
        ) : hasData ? (
          <ChartCanvas
            ariaLabel={`${title} za posledních ${monthCount} měsíců. Kliknutím na sloupec zobrazíš daný měsíc.`}
            className="h-full"
            createConfig={createConfig}
          />
        ) : (
          <p className="flex h-full items-center justify-center rounded-3xl bg-surface-subtle px-5 text-center text-sm font-medium text-foreground-muted">
            {noDataMessage}
          </p>
        )}
      </div>
    </div>
  );
}
