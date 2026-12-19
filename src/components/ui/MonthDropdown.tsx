"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronDown, ChevronRight, History } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList, { optionRowClassName } from "@/components/ui/OptionList";
import { formatMonthTitle } from "@/lib/history/monthPicker";
import type { HistoryMonthOption, MonthKey } from "@/lib/history/period";
import { cn } from "@/lib/utils";

import {
  useMonthNavigation,
  type SearchParamsSnapshot,
} from "./useMonthNavigation";

interface MonthDropdownProps {
  value: MonthKey;
  options: HistoryMonthOption[];
  searchParams?: SearchParamsSnapshot;
  // Název stránky na začátku nadpisu („Přehled“).
  pageTitle: string;

  // Předložka před měsícem: „Přehled za prosinec“, „Rozpočty na prosinec“.
  preposition: "za" | "na";
}

/**
 * Měsíc jako součást nadpisu stránky (UX2-3): „Přehled za prosinec ⌄“.
 * Celý nadpis se šipkou je tlačítko, které otevře souvislý seznam
 * měsíců s aktuálním nahoře. Vykresluje se uvnitř `<h1>` (`PageHeader`
 * `titleMonth`), čtečka tak slyší celý nadpis i tlačítko.
 *
 * Dřív byl měsíc samostatnou „pilulkou“ vedle nadpisu s průhledným
 * nativním `<select>` – systémový seznam do aplikace nezapadal.
 */
export default function MonthDropdown({
  value,
  options,
  searchParams = {},
  pageTitle,
  preposition,
}: MonthDropdownProps) {
  const { month, navigateToMonth } = useMonthNavigation(value, searchParams);

  // Výběr měsíce je jen na stránkách peněženky (adresa `/[walletId]/…`).
  const { walletId } = useParams<{ walletId: string }>();

  // Nabídka začíná aktuálním měsícem (nejnovější v historii).
  const currentMonth = options[0]?.value ?? month;

  const title = formatMonthTitle(month, currentMonth);

  return (
    // Celý nadpis je tlačítko – nabídku otevře klik kamkoli na něj.
    <InlinePicker
      label="Výběr měsíce"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          aria-label={`${pageTitle} ${preposition} ${title}. Změnit měsíc`}
          className={cn(
            "inline-flex max-w-full items-center gap-1 rounded-inner text-left align-baseline",
            "transition-colors hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          )}
        >
          <span className="truncate">
            {pageTitle} {preposition} {title}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-[0.8em] shrink-0 text-foreground-muted"
            strokeWidth={2.5}
          />
        </button>
      )}
    >
      {(close) => (
        <>
          {/* Stejný seznam voleb jako ostatní výběry v aplikaci. */}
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
           * Proklik do Historie (15. 12. 2026): výběr nabízí jen
           * 12 měsíců, takže kdo hledá starší data, otevře právě ho.
           * Historie není v navigaci – tady je k ní cesta na každé
           * stránce s měsícem, i na mobilu a se skrytými kartami
           * Přehledu. Seznam měsíců se posouvá, řádek proto zůstává
           * přichycený dole (`sticky`, s pozadím panelu a přes jeho
           * vnitřní okraj 8 px), aby byl vidět hned po otevření.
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
