"use client";

import { useCallback, useState, type ReactNode } from "react";

import { useRouter } from "next/navigation";

import type { ChartConfiguration } from "chart.js";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card, { type CardTone } from "@/components/ui/Card";
import TermHelp from "@/features/glossary/components/TermHelp";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SegmentedControl, {
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { dimChartColor } from "@/lib/charts/chart-colors";
import { formatMonthName } from "@/lib/month-format";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
  formatSignedCurrency,
} from "@/lib/formatters";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";
import { cn } from "@/lib/utils";

import type { HistoryPageData } from "../queries";
import { percentChange, type HistoryMonth } from "../year-summary";
import CategoryComparisonCard from "./CategoryComparisonCard";
import { CompareYearPicker, YearTitlePicker } from "./YearPickers";
import YearsTrendCard from "./YearsTrendCard";
import { TEXT } from "@/components/ui/typography";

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
    formatMonthName(`2000-${String(month).padStart(2, "0")}`, {
      month: "long",
    });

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

  // Porovnání má smysl až se dvěma roky.
  const comparePicker = data.years.length > 1 && (
    <CompareYearPicker
      walletId={walletId}
      years={data.years}
      year={year}
      compareYear={compareYear}
    />
  );

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Historie"
        // Historie se otevírá z Přehledu, v navigaci není (14. 12. 2026).
        back={{ href: `/${walletId}`, label: "Zpět na Přehled" }}
        titleMonth={
          <YearTitlePicker
            walletId={walletId}
            years={data.years}
            year={year}
            compareYear={compareYear}
          />
        }
        // Na mobilu je výběr pod hlavičkou, vedle nadpisu by se nevešel.
        rightContent={
          comparePicker && <div className="max-md:hidden">{comparePicker}</div>
        }
      />

      <div className={cn("@container flex flex-col gap-6", PAGE_GUTTER_RIGHT)}>
        {comparePicker && <div className="md:hidden">{comparePicker}</div>}

        {/*
         * U aktuálního roku se sčítají jen uplynulé měsíce – u obou let
         * stejně, aby porovnání dávalo smysl. Řekneme to nahlas.
         */}
        {isPartial && data.comparedMonthCount > 0 && (
          <p className={cn(TEXT.text, "-mt-2 text-foreground-muted")}>
            {compareYear === null
              ? `Rok ${year} zatím za ${describeMonthRange(data.comparedMonthCount)}.`
              : `Porovnává se ${describeMonthRange(data.comparedMonthCount)} obou let – letošní rok ještě neskončil.`}
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 @lg:grid-cols-2 @5xl:grid-cols-4">
          <SummaryCard
            label="Příjmy"
            tone="success"
            value={formatCurrency(summary.income)}
            valueClassName="text-success"
            change={
              compareSummary &&
              describePercentChange(
                summary.income,
                compareSummary.income,
                compareYear!,
              )
            }
          />

          <SummaryCard
            label="Výdaje"
            tone="danger"
            value={formatCurrency(summary.expenses)}
            change={
              compareSummary &&
              describePercentChange(
                summary.expenses,
                compareSummary.expenses,
                compareYear!,
              )
            }
          />

          <SummaryCard
            label="Bilance"
            help={
              <TermHelp
                term="balance"
                calculation={[
                  { label: "Příjmy", value: formatCurrency(summary.income) },
                  {
                    label: "Výdaje",
                    value: formatSignedCurrency(-summary.expenses),
                  },
                  {
                    label: "Bilance",
                    value: formatSignedCurrency(summary.balance),
                  },
                ]}
              />
            }
            tone="primary"
            value={formatSignedCurrency(summary.balance)}
            valueClassName={summary.balance < 0 ? "text-danger" : undefined}
            change={
              compareSummary &&
              describeAmountChange(
                summary.balance - compareSummary.balance,
                compareYear!,
              )
            }
          />

          {/*
           * Hlavní číslo v korunách jako u ostatních karet, podíl příjmů
           * jen jako doplněk pod ním. Změna proti roku jako u příjmů
           * a výdajů (dřív v „procentních bodech“ – nesrozumitelné).
           */}
          <SummaryCard
            label="Odloženo do spoření"
            tone="info"
            value={formatCurrency(summary.saved)}
            valueClassName="text-info"
            detail={
              summary.savedShare === null
                ? null
                : `${Math.round(summary.savedShare)} % příjmů`
            }
            change={
              compareSummary &&
              describePercentChange(
                summary.saved,
                compareSummary.saved,
                compareYear!,
              )
            }
          />
        </div>

        <MonthlyComparisonCard walletId={walletId} data={data} />

        {/* Vývoj napříč lety a výdaje podle kategorií (H3). */}
        <div className="grid grid-cols-1 items-start gap-6 @3xl:grid-cols-2">
          <YearsTrendCard
            walletId={walletId}
            yearTotals={data.yearTotals}
            year={year}
            compareYear={compareYear}
          />

          <CategoryComparisonCard
            categories={data.categories}
            year={year}
            compareYear={compareYear}
          />
        </div>
      </div>
    </div>
  );
}

interface SummaryChange {
  // Směr šipky: nahoru, dolů, beze změny.
  direction: "up" | "down" | "same";
  text: string;
}

// Změna v procentech: „+9 % proti 2025“.
function describePercentChange(
  current: number,
  previous: number,
  compareYear: number,
): SummaryChange {
  const percent = percentChange(current, previous);

  if (percent === null) {
    return { direction: "same", text: `V roce ${compareYear} nic` };
  }

  if (percent === 0) {
    return { direction: "same", text: `Stejně jako ${compareYear}` };
  }

  return {
    direction: percent > 0 ? "up" : "down",
    text: `${percent > 0 ? "+" : "−"}${Math.abs(percent)} % proti ${compareYear}`,
  };
}

// Změna v korunách (bilance může být záporná – procenta by mátla).
function describeAmountChange(
  difference: number,
  compareYear: number,
): SummaryChange {
  if (Math.abs(difference) < 0.005) {
    return { direction: "same", text: `Stejně jako ${compareYear}` };
  }

  return {
    direction: difference > 0 ? "up" : "down",
    text: `${difference > 0 ? "+" : "−"} ${formatCurrency(Math.abs(difference))} proti ${compareYear}`,
  };
}

const CHANGE_ICONS = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  same: Minus,
} as const;

/**
 * Karta souhrnu: štítek karty malými verzálkami (rozhodnutí 19), velké
 * číslo (nezalomí se – znaménko a částka drží pohromadě), případně
 * doplněk pod ním a změna proti porovnávanému roku. Změna je neutrální
 * (šipka, bez červené) – víc výdajů nemusí být problém.
 */
function SummaryCard({
  label,
  help,
  tone,
  value,
  valueClassName,
  detail,
  change,
}: {
  label: string;

  // Nápověda „?“ vedle štítku.
  help?: ReactNode;
  tone: CardTone;
  value: string;
  valueClassName?: string;
  detail?: string | null;
  change?: SummaryChange | null;
}) {
  const Icon = change ? CHANGE_ICONS[change.direction] : null;

  return (
    <Card tone={tone}>
      <div className="flex items-center gap-1.5">
        <p className={TEXT.label}>{label}</p>
        {help}
      </div>

      <p
        className={cn(
          // Ve čtyřech sloupcích (@5xl) menší, aby se částka vešla na řádek.
          TEXT.title,
          "mt-3 whitespace-nowrap text-foreground",
          valueClassName,
        )}
      >
        {value}
      </p>

      {detail && (
        <p className={cn(TEXT.text, "mt-1 text-foreground-muted")}>{detail}</p>
      )}

      {change && Icon && (
        <p
          className={cn(
            TEXT.text,
            "mt-2 flex items-center gap-1 text-foreground-muted",
          )}
        >
          <Icon size={16} aria-hidden="true" className="shrink-0" />
          {change.text}
        </p>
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
          maxBarThickness: 22,
        });
      }

      datasets.push({
        label: String(year),
        data: values(months),
        backgroundColor: color,
        maxBarThickness: 22,
      });

      // Datové řady jsou [porovnávaný?, vybraný] – rok podle pořadí.
      const yearOf = (datasetIndex: number) =>
        datasets.length === 2 && datasetIndex === 0 ? compareYear! : year;

      return {
        type: "bar",
        data: {
          labels: months.map((month) =>
            formatMonthName(month.month, { month: "short" }),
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
                    formatMonthName(months[items[0].dataIndex].month, {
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
        <p className={TEXT.label}>Po měsících</p>

        <SegmentedControl
          ariaLabel="Co graf ukazuje"
          options={METRIC_OPTIONS}
          value={metric}
          onChange={setMetric}
          className="-mt-3"
        />
      </div>

      {/* Legenda: vybraný rok plnou barvou, porovnávaný tlumeně. */}
      <ul className={cn(TEXT.caption, "mt-3 flex flex-wrap gap-x-4 gap-y-1")}>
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
