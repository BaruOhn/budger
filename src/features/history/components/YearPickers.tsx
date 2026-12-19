"use client";

import { useRouter } from "next/navigation";

import { ChevronDown } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList from "@/components/ui/OptionList";
import { cn } from "@/lib/utils";

import {
  HISTORY_COMPARE_PARAM,
  HISTORY_YEAR_PARAM,
  NO_COMPARE_VALUE,
} from "../yearSummary";
import { TEXT } from "@/components/ui/typography";

// Adresa Historie s danými roky (porovnání „ne“ = bez porovnání).
function historyHref(
  walletId: string,
  year: number,
  compareYear: number | null,
): string {
  const params = new URLSearchParams({
    [HISTORY_YEAR_PARAM]: String(year),
    [HISTORY_COMPARE_PARAM]:
      compareYear === null ? NO_COMPARE_VALUE : String(compareYear),
  });

  return `/${walletId}/historie?${params.toString()}`;
}

/**
 * Rok jako součást nadpisu stránky („Historie za rok 2025 ⌄“) – stejný
 * vzor jako výběr měsíce na ostatních stránkách (`MonthDropdown`).
 * Nabízí jen roky s daty peněženky.
 */
export function YearTitlePicker({
  walletId,
  years,
  year,
  compareYear,
}: {
  walletId: string;
  years: readonly number[];
  year: number;
  compareYear: number | null;
}) {
  const router = useRouter();

  return (
    <InlinePicker
      label="Výběr roku"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          aria-label={`Historie za rok ${year}. Změnit rok`}
          className={cn(
            "inline-flex max-w-full items-center gap-1 rounded-inner text-left align-baseline",
            "transition-colors hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          )}
        >
          <span className="truncate">Historie za rok {year}</span>
          <ChevronDown
            aria-hidden="true"
            className="size-[0.8em] shrink-0 text-foreground-muted"
            strokeWidth={2.5}
          />
        </button>
      )}
    >
      {(close) => (
        <OptionList
          compact
          ariaLabel="Rok"
          options={years.map((option, index) => ({
            value: String(option),
            label: String(option),
            hint: index === 0 ? "Aktuální" : undefined,
          }))}
          value={String(year)}
          onChange={(next) => {
            close();

            const nextYear = Number(next);

            // Porovnání se stejným rokem nedává smysl – výchozí porovnání.
            router.push(
              nextYear === compareYear
                ? `/${walletId}/historie?${HISTORY_YEAR_PARAM}=${nextYear}`
                : historyHref(walletId, nextYear, compareYear),
            );
          }}
        />
      )}
    </InlinePicker>
  );
}

/**
 * Porovnávaný rok jako pilulka vedle nadpisu („Porovnat s rokem 2024 ⌄“),
 * s volbou Bez porovnání.
 */
export function CompareYearPicker({
  walletId,
  years,
  year,
  compareYear,
}: {
  walletId: string;
  years: readonly number[];
  year: number;
  compareYear: number | null;
}) {
  const router = useRouter();

  const options = [
    ...years
      .filter((option) => option !== year)
      .map((option) => ({ value: String(option), label: String(option) })),
    { value: NO_COMPARE_VALUE, label: "Bez porovnání" },
  ];

  return (
    <InlinePicker
      label="Porovnávaný rok"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface-subtle px-4",
            TEXT.strong,
            "text-foreground-muted transition-colors",
            "hover:bg-surface-hover hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          )}
        >
          {compareYear === null
            ? "Bez porovnání"
            : `Porovnat s rokem ${compareYear}`}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <OptionList
          compact
          ariaLabel="Porovnat s rokem"
          options={options}
          value={compareYear === null ? NO_COMPARE_VALUE : String(compareYear)}
          onChange={(next) => {
            close();

            router.push(
              historyHref(
                walletId,
                year,
                next === NO_COMPARE_VALUE ? null : Number(next),
              ),
            );
          }}
        />
      )}
    </InlinePicker>
  );
}
