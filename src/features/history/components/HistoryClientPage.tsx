"use client";

import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import Card, { type CardTone } from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import {
  CARD_EDGE_INDENT,
  PAGE_GUTTER_RIGHT,
} from "@/components/ui/page-gutter";
import { TEXT } from "@/components/ui/typography";
import TermHelp from "@/features/glossary/components/TermHelp";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import { formatMonthName } from "@/lib/month-format";
import { cn } from "@/lib/utils";

import type { HistoryPageData } from "../types";
import { percentChange, type YearSummary } from "../year-summary";
import CategoryComparisonCard from "./CategoryComparisonCard";
import CompareYearPicker from "./CompareYearPicker";
import MonthlyComparisonCard from "./MonthlyComparisonCard";
import YearsTrendCard from "./YearsTrendCard";
import YearTitlePicker from "./YearTitlePicker";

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
          <p
            className={cn(
              TEXT.text,
              "-mt-2 text-foreground-muted",
              CARD_EDGE_INDENT,
            )}
          >
            {compareYear === null
              ? `Rok ${year} zatím za ${describeMonthRange(data.comparedMonthCount)}.`
              : `Letošní rok ještě neskončil, proto se u obou let porovnává jen ${describeMonthRange(data.comparedMonthCount)}.`}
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
        <h2 className={TEXT.label}>{label}</h2>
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
