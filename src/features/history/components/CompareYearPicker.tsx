"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList from "@/components/ui/OptionList";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { buildHistoryHref } from "../year-summary";

// Hodnota volby „Bez porovnání“, rok to být nemůže.
const NO_COMPARE = "";

/**
 * Vykreslí porovnávaný rok jako pilulku vedle nadpisu („Porovnat s rokem
 * 2024 ⌄“) s volbou Bez porovnání.
 */
export default function CompareYearPicker({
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
    { value: NO_COMPARE, label: "Bez porovnání" },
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
          value={compareYear === null ? NO_COMPARE : String(compareYear)}
          onChange={(next) => {
            close();
            router.push(
              buildHistoryHref(
                walletId,
                year,
                next === NO_COMPARE ? null : Number(next),
              ),
            );
          }}
        />
      )}
    </InlinePicker>
  );
}
