"use client";

import { useRouter } from "next/navigation";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList from "@/components/ui/OptionList";
import TitlePickerLabel from "@/components/ui/TitlePickerLabel";
import { cn } from "@/lib/utils";

import { buildHistoryHref } from "../year-summary";

/**
 * Vykreslí rok jako součást nadpisu („Historie za rok 2025 ⌄“), stejně
 * jako výběr měsíce na ostatních stránkách. Nabízí jen roky s daty.
 */
export default function YearTitlePicker({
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
            "max-w-full rounded-inner text-left",
            "transition-colors hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          )}
        >
          <TitlePickerLabel lead="Historie za rok" value={year} />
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
            router.push(buildHistoryHref(walletId, Number(next), compareYear));
          }}
        />
      )}
    </InlinePicker>
  );
}
