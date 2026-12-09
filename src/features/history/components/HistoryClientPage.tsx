"use client";

import { useCallback, useState } from "react";

import { useRouter } from "next/navigation";

import type { ChartConfiguration } from "chart.js";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SegmentedControl, {
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { dimChartColor, formatMonthKey } from "@/lib/charts/monthChartFormat";
import { registerTrendChart } from "@/lib/charts/registerTrendChart";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
  formatSignedCurrency,
} from "@/lib/formatters";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/history/period";
import { cn } from "@/lib/utils";

import type { HistoryPageData } from "../queries";
import { percentChange, type HistoryMonth } from "../yearSummary";
import { CompareYearPicker, YearTitlePicker } from "./YearPickers";

registerTrendChart();

type Metric = "expenses" | "income" | "balance";

// Příjmy zeleně jako ve formulářích (rozhodnutí 19).
const METRIC_OPTIONS: readonly SegmentedOption<Metric>[] = [
  { value: "expenses", label: "Výdaje" },
  { value: "income", label: "Příjmy", tone: "success" },
  { value: "balance", label: "Bilance" },
];

const METRIC_LABELS: Record<Metric, string> = {
  expenses: "Výdaje",
  income: "Příjmy",
  balance: "Bilance",
};

// Měsíce „leden–listopad“ pro poznámku o srovnatelném období.
function describeMonthRange(monthCount: number): string {
  const name = (month: number) =>
    formatMonthKey(`2000-${String(month).padStart(2, "0")}`, { month: "long" });

  return monthCount === 1 ? name(1) : `${name(1)}–${name(monthCount)}`;
}

/**
 * Stránka Historie (FE-3, rozhodnutí 33): rok jako součást nadpisu,
 * porovnávaný rok vedle, souhrn roku s rozdíly a graf po měsících obou
 * let. Klik na sloupec otevře Transakce daného měsíce.
 */
export default function HistoryClientPage({
  walletId,
  data,
}: {
  walletId: string;
  data: HistoryPageData;
}) {
  const { year, compareYear, summary, compareSummary } = data;

  const isPartial = data.comparedMonthCount < 12;

  return (
    <div className="flex flex-col pb-12">
      <PageHeader
        title="Historie"
        titleMonth={
          <YearTitlePicker
            walletId={walletId}
            years={data.years}
            year={year}
            compareYear={compareYear}
          />
        }
        rightContent={
          data.years.length > 1 && (
            <CompareYearPicker
              walletId={walletId}
              years={data.years}
              year={year}
              compareYear={compareYear}
            />
          )
        }
      />

      <div className={cn("flex flex-col gap-6", PAGE_GUTTER_RIGHT)}>
        {/*
         * U aktuálního roku se sčítají jen uplynulé měsíce – u obou let
         * stejně, aby porovnání dávalo smysl. Řekneme to nahlas.
         */}
        {isPartial && data.comparedMonthCount > 0 && (
          <p className="-mt-2 text-sm font-medium text-foreground-muted">
            {compareYear === null
              ? `Rok ${year} zatím za ${describeMonthRange(data.comparedMonthCount)}.`
              : `Porovnává se ${describeMonthRange(data.comparedMonthCount)} obou let – letošní rok ještě neskončil.`}
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Příjmy"
            value={formatCurrency(summary.income)}
            valueClassName="text-success"
            change={
              compareSummary && {
                percent: percentChange(summary.income, compareSummary.income),
                compareYear: compareYear!,
              }
            }
          />

          <SummaryCard
            label="Výdaje"
            value={formatCurrency(summary.expenses)}
            change={
              compareSummary && {
                percent: percentChange(
                  summary.expenses,
                  compareSummary.expenses,
                ),
                compareYear: compareYear!,
              }
            }
          />

          <SummaryCard
            label="Bilance"
            value={formatSignedCurrency(summary.balance)}
            valueClassName={summary.balance < 0 ? "text-danger" : undefined}
            note={
              compareSummary &&
              describeDifference(
                summary.balance - compareSummary.balance,
                compareYear!,
              )
            }
          />

          <SummaryCard
            label="Odloženo do spoření"
            value={
              summary.savedShare === null
                ? formatCurrency(summary.saved)
                : `${Math.round(summary.savedShare)} % příjmů`
            }
            valueClassName="text-info"
            note={
              compareSummary &&
              summary.savedShare !== null &&
              compareSummary.savedShare !== null
                ? describePointsDifference(
                    summary.savedShare - compareSummary.savedShare,
                    compareYear!,
                  )
                : summary.savedShare !== null
                  ? `${formatCurrency(summary.saved)} za rok`
                  : null
            }
          />
        </div>

        <MonthlyComparisonCard walletId={walletId} data={data} />
      </div>
    </div>
  );
}

// Rozdíl v korunách slovy: „o 12 400 Kč víc než 2024“.
function describeDifference(difference: number, compareYear: number): string {
  if (Math.abs(difference) < 0.005) {
    return `Stejně jako ${compareYear}`;
  }

  return `O ${formatCurrency(Math.abs(difference))} ${difference > 0 ? "víc" : "míň"} než ${compareYear}`;
}

// Rozdíl podílu v procentních bodech: „o 4 p. b. víc než 2024“.
function describePointsDifference(
  difference: number,
  compareYear: number,
): string {
  const points = Math.round(difference);

  if (points === 0) {
    return `Stejně jako ${compareYear}`;
  }

  return `O ${Math.abs(points)} p. b. ${points > 0 ? "víc" : "míň"} než ${compareYear}`;
}

/**
 * Karta souhrnu: štítek karty malými verzálkami (rozhodnutí 19), velké
 * číslo a pod ním změna proti porovnávanému roku. Změna je neutrální
 * (šipka, bez červené) – víc výdajů nemusí být problém.
 */
function SummaryCard({
  label,
  value,
  valueClassName,
  change,
  note,
}: {
  label: string;
  value: string;
  valueClassName?: string;
  change?: { percent: number | null; compareYear: number } | null;
  note?: string | null;
}) {
  const Icon =
    change?.percent == null || change.percent === 0
      ? Minus
      : change.percent > 0
        ? ArrowUpRight
        : ArrowDownRight;

  return (
    <Card>
      <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
        {label}
      </p>

      <p
        className={cn(
          "mt-3 text-2xl font-black tracking-tight text-foreground md:text-3xl",
          valueClassName,
        )}
      >
        {value}
      </p>

      {change && (
        <p className="mt-2 flex items-center gap-1 text-sm font-bold text-foreground-muted">
          <Icon size={16} aria-hidden="true" className="shrink-0" />
          {change.percent === null
            ? `V roce ${change.compareYear} nic`
            : `${change.percent > 0 ? "+" : change.percent < 0 ? "−" : ""}${Math.abs(change.percent)} % proti ${change.compareYear}`}
        </p>
      )}

      {note && (
        <p className="mt-2 text-sm font-bold text-foreground-muted">{note}</p>
      )}
    </Card>
  );
}

/**
 * Graf po měsících: vybraný rok plnou barvou, porovnávaný rok tlumeně
 * vedle (stejný měsíc vedle sebe). Přepínač Výdaje / Příjmy / Bilance.
 * Budoucí měsíce aktuálního roku se nekreslí. Klik na sloupec otevře
 * Transakce daného měsíce (i staršího než 12 měsíců, H1).
 */
function MonthlyComparisonCard({
  walletId,
  data,
}: {
  walletId: string;
  data: HistoryPageData;
}) {
  const router = useRouter();

  const [metric, setMetric] = useState<Metric>("expenses");

  const { year, compareYear, months, compareMonths, currentMonth } = data;

  const hasData = [...months, ...(compareMonths ?? [])].some(
    (month) => month.income > 0 || month.expenses > 0,
  );

  const createConfig = useCallback(
    (
      theme: Parameters<
        React.ComponentProps<typeof ChartCanvas<"bar">>["createConfig"]
      >[0],
    ): ChartConfiguration<"bar"> => {
      const color =
        metric === "income"
          ? theme.success
          : metric === "balance"
            ? theme.info
            : theme.primary;

      // Budoucí měsíc nemá hodnotu (žádný sloupec, ani nulový).
      const values = (list: readonly HistoryMonth[]) =>
        list.map((month) =>
          month.month > currentMonth ? null : month[metric],
        );

      const datasets: ChartConfiguration<"bar">["data"]["datasets"] = [];

      if (compareMonths && compareYear !== null) {
        datasets.push({
          label: String(compareYear),
          data: values(compareMonths),
          backgroundColor: dimChartColor(color, true),
          borderRadius: 6,
          maxBarThickness: 22,
        });
      }

      datasets.push({
        label: String(year),
        data: values(months),
        backgroundColor: color,
        borderRadius: 6,
        maxBarThickness: 22,
      });

      // Datové řady jsou [porovnávaný?, vybraný] – rok podle pořadí.
      const yearOf = (datasetIndex: number) =>
        datasets.length === 2 && datasetIndex === 0 ? compareYear! : year;

      return {
        type: "bar",
        data: {
          labels: months.map((month) =>
            formatMonthKey(month.month, { month: "short" }),
          ),
          datasets,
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
                    formatMonthKey(months[items[0].dataIndex].month, {
                      month: "long",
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
            const element = elements[0];

            if (!element) {
              return;
            }

            const monthNumber = String(element.index + 1).padStart(2, "0");

            router.push(
              `/${walletId}/transakce?${HISTORY_MONTH_QUERY_PARAM}=${yearOf(element.datasetIndex)}-${monthNumber}`,
            );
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
        <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
          Po měsících
        </p>

        <SegmentedControl
          ariaLabel="Co graf ukazuje"
          options={METRIC_OPTIONS}
          value={metric}
          onChange={setMetric}
          className="-mt-3"
        />
      </div>

      {/* Legenda: vybraný rok plnou barvou, porovnávaný tlumeně. */}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-foreground-muted">
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "size-3 rounded-full",
              metric === "income"
                ? "bg-success"
                : metric === "balance"
                  ? "bg-info"
                  : "bg-primary",
            )}
          />
          {METRIC_LABELS[metric]} {year}
        </li>

        {compareYear !== null && (
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "size-3 rounded-full opacity-40",
                metric === "income"
                  ? "bg-success"
                  : metric === "balance"
                    ? "bg-info"
                    : "bg-primary",
              )}
            />
            {METRIC_LABELS[metric]} {compareYear}
          </li>
        )}
      </ul>

      {hasData ? (
        <ChartCanvas
          ariaLabel={`${METRIC_LABELS[metric]} po měsících v roce ${year}${compareYear === null ? "" : ` a ${compareYear}`}. Kliknutím na sloupec zobrazíš transakce daného měsíce.`}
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
