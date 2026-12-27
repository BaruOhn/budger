"use client";

import { useCallback, useState, type ComponentProps } from "react";
import type { ChartConfiguration } from "chart.js";
import { useRouter } from "next/navigation";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import SegmentedControl, {
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { TEXT } from "@/components/ui/typography";
import { dimChartColor } from "@/lib/charts/chart-colors";
import { moneyChartOptions } from "@/lib/charts/money-chart-options";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import { capitalizeFirstLetter } from "@/lib/formatters";
import { formatMonthName } from "@/lib/month-format";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";
import type { MonthTotals } from "@/lib/month-totals";
import { cn } from "@/lib/utils";

import type { HistoryPageData } from "../queries";

registerTrendChart();

type Metric = "expenses" | "income" | "balance";

type ChartTheme = Parameters<
  ComponentProps<typeof ChartCanvas<"bar">>["createConfig"]
>[0];

const METRICS: Record<
  Metric,
  { label: string; dotClass: string; color: (theme: ChartTheme) => string }
> = {
  expenses: {
    label: "Výdaje",
    dotClass: "bg-primary",
    color: (theme) => theme.primary,
  },
  income: {
    label: "Příjmy",
    dotClass: "bg-success",
    color: (theme) => theme.success,
  },
  balance: {
    label: "Bilance",
    dotClass: "bg-info",
    color: (theme) => theme.info,
  },
};

// Příjmy jsou zelené jako ve formulářích.
const METRIC_OPTIONS: readonly SegmentedOption<Metric>[] = [
  { value: "expenses", label: METRICS.expenses.label },
  { value: "income", label: METRICS.income.label, tone: "success" },
  { value: "balance", label: METRICS.balance.label },
];

/**
 * Vykreslí graf po měsících: vybraný rok plnou barvou a porovnávaný
 * tlumeně vedle. Klik na sloupec otevře Transakce daného měsíce, i staršího
 * než 12 měsíců.
 */
export default function MonthlyComparisonCard({
  walletId,
  data,
}: {
  walletId: string;
  data: HistoryPageData;
}) {
  const router = useRouter();
  const [metric, setMetric] = useState<Metric>("expenses");
  const { year, compareYear, months, compareMonths, currentMonth } = data;
  const { label, dotClass } = METRICS[metric];
  const hasData = [...months, ...(compareMonths ?? [])].some(
    (month) => month.income > 0 || month.expenses > 0,
  );

  const createConfig = useCallback(
    (theme: ChartTheme): ChartConfiguration<"bar"> => {
      const color = METRICS[metric].color(theme);

      // Budoucí měsíc dostane `null`, aby neměl ani nulový sloupec.
      const values = (list: readonly MonthTotals[]) =>
        list.map((month) =>
          month.month > currentMonth ? null : month[metric],
        );
      const datasets: ChartConfiguration<"bar">["data"]["datasets"] = [];
      const datasetYears: number[] = [];

      if (compareMonths && compareYear !== null) {
        datasets.push({
          label: String(compareYear),
          data: values(compareMonths),
          backgroundColor: dimChartColor(color, true),
          maxBarThickness: 22,
        });
        datasetYears.push(compareYear);
      }

      datasets.push({
        label: String(year),
        data: values(months),
        backgroundColor: color,
        maxBarThickness: 22,
      });
      datasetYears.push(year);

      return {
        type: "bar",
        data: {
          labels: months.map((month) =>
            formatMonthName(month.month, { month: "short" }),
          ),
          datasets,
        },
        options: moneyChartOptions<"bar">(theme, {
          tooltipTitle: (index) =>
            capitalizeFirstLetter(
              formatMonthName(months[index].month, { month: "long" }),
            ),
          onSelect: ({ index, datasetIndex }) => {
            const monthNumber = String(index + 1).padStart(2, "0");

            router.push(
              `/${walletId}/transakce?${HISTORY_MONTH_QUERY_PARAM}=${datasetYears[datasetIndex]}-${monthNumber}`,
            );
          },
        }),
      };
    },
    [
      metric,
      months,
      compareMonths,
      compareYear,
      year,
      currentMonth,
      router,
      walletId,
    ],
  );

  return (
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className={TEXT.label}>Po měsících</h2>

        <SegmentedControl
          ariaLabel="Co graf ukazuje"
          options={METRIC_OPTIONS}
          value={metric}
          onChange={setMetric}
          className="-mt-3"
        />
      </div>

      <ul className={cn(TEXT.caption, "mt-3 flex flex-wrap gap-x-4 gap-y-1")}>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn("size-3 rounded-full", dotClass)}
          />
          {label} {year}
        </li>

        {compareYear !== null && (
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn("size-3 rounded-full opacity-40", dotClass)}
            />
            {label} {compareYear}
          </li>
        )}
      </ul>

      {hasData ? (
        <ChartCanvas
          ariaLabel={`${label} po měsících v roce ${year}${compareYear === null ? "" : ` a ${compareYear}`}. Kliknutím na sloupec zobrazíš transakce daného měsíce.`}
          className="mt-3 h-72"
          createConfig={createConfig}
        />
      ) : (
        <EmptyState
          className="mt-3"
          description="Za vybrané roky zatím nejsou žádné příjmy ani výdaje."
        />
      )}
    </Card>
  );
}
