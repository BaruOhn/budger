"use client";

import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

import type { HistoryMonthOption, MonthKey } from "@/lib/history/period";

import {
  useMonthNavigation,
  type SearchParamsSnapshot,
} from "./useMonthNavigation";

interface MonthDropdownProps {
  value: MonthKey;
  options: HistoryMonthOption[];
  searchParams?: SearchParamsSnapshot;
  className?: string;

  /*
   * Ukázat i název vybraného měsíce. Potřeba, když nadpisem stránky
   * není měsíc, ale název stránky (rozhodnutí 16).
   */
  showLabel?: boolean;
}

/**
 * Kompaktní výběr měsíce vedle nadpisu stránky.
 *
 * Viditelné je jen kulaté tlačítko se šipkou. Přes něj je položený
 * průhledný nativní <select>, takže kliknutí otevře systémový seznam
 * měsíců a ovládání klávesnicí i čtečkou obrazovky funguje bez
 * vlastní implementace rozbalovacího menu.
 */
export default function MonthDropdown({
  value,
  options,
  searchParams = {},
  className,
  showLabel = false,
}: MonthDropdownProps) {
  const { isPending, navigateToMonth } = useMonthNavigation(
    value,
    searchParams,
  );

  const selectedLabel = options.find((option) => option.value === value)?.label;

  return (
    <div
      className={cn(
        "relative inline-flex h-10 shrink-0",
        "items-center justify-center gap-1.5",
        showLabel ? "pl-4 pr-3 text-sm font-bold" : "w-10",
        "rounded-full bg-surface text-foreground-muted",
        "transition-colors",
        "hover:bg-surface-hover hover:text-foreground",
        "focus-within:ring-2 focus-within:ring-focus-ring",
        isPending && "opacity-60",
        className,
      )}
      aria-busy={isPending}
    >
      {showLabel && <span aria-hidden="true">{selectedLabel}</span>}

      <ChevronDown size={20} aria-hidden="true" />

      <select
        value={value}
        disabled={isPending}
        onChange={(event) => navigateToMonth(event.target.value)}
        aria-label="Vybrat zobrazovaný měsíc"
        className="absolute inset-0 cursor-pointer appearance-none opacity-0 disabled:cursor-wait"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
