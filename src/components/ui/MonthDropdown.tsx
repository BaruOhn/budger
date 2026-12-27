"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, History } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList, { optionRowClassName } from "@/components/ui/OptionList";
import { formatMonthTitle } from "@/lib/month-format";
import type { HistoryMonthOption, MonthKey } from "@/lib/month-period";
import type { SearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

import TitlePickerLabel from "./TitlePickerLabel";
import { useMonthNavigation } from "./use-month-navigation";

interface MonthDropdownProps {
  value: MonthKey;
  options: HistoryMonthOption[];
  searchParams?: SearchParams;
  pageTitle: string;
  preposition: "za" | "na";
}

/**
 * Vykreslí nadpis stránky jako výběr měsíce („Přehled za prosinec ⌄“).
 *
 * Vykreslujeme ho uvnitř `<h1>`, aby čtečka slyšela celý nadpis
 * i tlačítko.
 */
export default function MonthDropdown({
  value,
  options,
  searchParams = {},
  pageTitle,
  preposition,
}: MonthDropdownProps) {
  const { month, navigateToMonth } = useMonthNavigation(value, searchParams);

  const { walletId } = useParams<{ walletId: string }>();

  // Nabídka začíná aktuálním měsícem.
  const currentMonth = options[0]?.value ?? month;
  const title = formatMonthTitle(month, currentMonth);

  return (
    <InlinePicker
      label="Výběr měsíce"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          aria-label={`${pageTitle} ${preposition} ${title}. Změnit měsíc`}
          className={cn(
            "max-w-full rounded-inner text-left",
            "transition-colors hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          )}
        >
          <TitlePickerLabel
            lead={`${pageTitle} ${preposition}`}
            value={title}
          />
        </button>
      )}
    >
      {(close) => (
        <>
          <OptionList
            compact
            ariaLabel="Měsíc"
            options={options.map((option) => ({
              value: option.value,
              label: option.label,
              hint: option.value === currentMonth ? "Aktuální" : undefined,
            }))}
            value={month}
            onChange={(next) => {
              navigateToMonth(next);
              close();
            }}
          />

          {/*
           * Výběr nabízí jen 12 měsíců a Historie není v navigaci, proto
           * k ní vede cesta odsud. Řádek přichytíme dole, aby byl vidět
           * hned po otevření i u dlouhého seznamu.
           */}
          <div className="sticky -bottom-2 -mx-2 -mb-2 bg-surface px-2 pb-2 pt-1">
            <Link
              href={`/${walletId}/historie`}
              onClick={close}
              className={cn(
                optionRowClassName(false, true),
                "text-foreground-muted hover:text-foreground",
              )}
            >
              <History size={16} aria-hidden="true" className="shrink-0" />
              <span className="flex-1">Starší měsíce a roky</span>
              <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
            </Link>
          </div>
        </>
      )}
    </InlinePicker>
  );
}
