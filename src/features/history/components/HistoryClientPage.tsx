"use client";

import {
  useCallback,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import type { ChartConfiguration } from "chart.js";
import { useRouter } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import ChartCanvas from "@/components/charts/ChartCanvas";
import Card, { type CardTone } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SegmentedControl, {
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { TEXT } from "@/components/ui/typography";
import TermHelp from "@/features/glossary/components/TermHelp";
import { dimChartColor } from "@/lib/charts/chart-colors";
import { registerTrendChart } from "@/lib/charts/register-trend-chart";
import {
  capitalizeFirstLetter,
  formatAxisCurrency,
  formatCurrency,
  formatSignedCurrency,
} from "@/lib/formatters";
import { formatMonthName } from "@/lib/month-format";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";
import type { MonthTotals } from "@/lib/month-totals";
import { cn } from "@/lib/utils";

import type { HistoryPageData } from "../queries";
import { percentChange, type YearSummary } from "../year-summary";
import CategoryComparisonCard from "./CategoryComparisonCard";
import CompareYearPicker from "./CompareYearPicker";
import YearsTrendCard from "./YearsTrendCard";
import YearTitlePicker from "./YearTitlePicker";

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

const CHANGE_ICONS = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  same: Minus,
} as const;

interface SummaryChange {
  direction: keyof typeof CHANGE_ICONS;
  text: string;
}

// Vrátí rozsah měsíců od ledna, např. „leden–listopad“.
function describeMonthRange(monthCount: number): string {
  const name = (month: number) =>
    formatMonthName(`2000-${String(month).padStart(2, "0")}`, {
      month: "long",
    });

  return monthCount === 1 ? name(1) : `${name(1)}–${name(monthCount)}`;
}

// Vrátí změnu v procentech, např. „+9 % proti 2025“.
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

// Bilanci porovnáme v korunách, u záporné bilance by procenta mátla.
function describeAmountChange(
  difference: number,
  compareYear: number,
): SummaryChange {
  if (Math.abs(difference) < 0.005) {
    return { direction: "same", text: `Stejně jako ${compareYear}` };
  }

  return {
    direction: difference > 0 ? "up" : "down",
    text: `${formatSignedCurrency(difference)} proti ${compareYear}`,
  };
}

/**
 * Vykreslí stránku Historie: rok v nadpisu, porovnávaný rok vedle, souhrn
 * roku se změnami, graf po měsících, vývoj napříč lety a výdaje podle
 * kategorií.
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

  // Porovnání nabídneme až se dvěma roky.
  const comparePicker = data.years.length > 1 && (
    <CompareYearPicker
      walletId={walletId}
      years={data.years}
      year={year}
      compareYear={compareYear}
    />
  );

  // Změnu proti porovnávanému roku spočítáme jen s porovnáním.
  const changeFrom = (
    describe: (compared: YearSummary, compareYear: number) => SummaryChange,
  ) =>
    compareSummary && compareYear !== null
      ? describe(compareSummary, compareYear)
      : null;

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Historie"
        // Historie v navigaci není, otevírá se z Přehledu.
        back={{ href: `/${walletId}`, label: "Zpět na Přehled" }}
        titleMonth={
          <YearTitlePicker
            walletId={walletId}
            years={data.years}
            year={year}
            compareYear={compareYear}
          />
        }
        // Na mobilu se výběr vedle nadpisu nevejde, dáme ho pod hlavičku.
        rightContent={
          comparePicker && <div className="max-md:hidden">{comparePicker}</div>
        }
      />

      <div className={cn("@container flex flex-col gap-6", PAGE_GUTTER_RIGHT)}>
        {comparePicker && <div className="md:hidden">{comparePicker}</div>}

        {/* U aktuálního roku sčítáme jen uplynulé měsíce, proto to řekneme nahlas. */}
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
            change={changeFrom((compared, compareTo) =>
              describePercentChange(summary.income, compared.income, compareTo),
            )}
          />

          <SummaryCard
            label="Výdaje"
            tone="danger"
            value={formatCurrency(summary.expenses)}
            change={changeFrom((compared, compareTo) =>
              describePercentChange(
                summary.expenses,
                compared.expenses,
                compareTo,
              ),
            )}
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
            change={changeFrom((compared, compareTo) =>
              describeAmountChange(
                summary.balance - compared.balance,
                compareTo,
              ),
            )}
          />

          {/* Hlavní číslo je v korunách jako u ostatních karet, podíl příjmů jen doplní. */}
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
            change={changeFrom((compared, compareTo) =>
              describePercentChange(summary.saved, compared.saved, compareTo),
            )}
          />
        </div>

        <MonthlyComparisonCard walletId={walletId} data={data} />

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

/*
 * Změnu proti porovnávanému roku ukážeme neutrálně, šipkou bez červené,
 * protože víc výdajů nemusí být problém. Částka se nezalomí, aby znaménko
 * zůstalo u čísla.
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

/*
 * Graf po měsících ukazuje vybraný rok plnou barvou a porovnávaný tlumeně
 * vedle. Klik na sloupec otevře Transakce daného měsíce, i staršího než
 * 12 měsíců.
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

                // Haléře na ose neukazujeme, značky jsou zaokrouhlené.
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
              `/${walletId}/transakce?${HISTORY_MONTH_QUERY_PARAM}=${datasetYears[element.datasetIndex]}-${monthNumber}`,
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
