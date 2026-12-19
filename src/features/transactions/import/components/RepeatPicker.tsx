"use client";

import { ChevronDown, Repeat } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList from "@/components/ui/OptionList";
import { cn } from "@/lib/utils";

import type { ImportReviewRepeatOption, RepeatValue } from "../types";

interface RepeatPickerProps {
  value: RepeatValue;
  repeats: ImportReviewRepeatOption[];
  disabled: boolean;
  onChange: (value: RepeatValue) => void;
}

/**
 * Opakování v řádku kontroly importu: tlačítko s nabídkou voleb ve stylu
 * aplikace (`OptionList`) místo nativního `<select>`.
 */
export function RepeatPicker({
  value,
  repeats,
  disabled,
  onChange,
}: RepeatPickerProps) {
  const isWithoutRepeat = value === "none";

  const selectedLabel =
    repeats.find((repeat) => repeat.value === value)?.label ?? "";

  return (
    <InlinePicker
      label="Opakování"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          disabled={disabled}
          aria-label={`Opakování: ${selectedLabel}. Změnit`}
          title={`Opakování: ${selectedLabel}`}
          className={cn(
            "flex min-h-5 items-center gap-1 rounded-full px-1.5 py-0.5",
            "font-bold transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            "disabled:cursor-not-allowed disabled:opacity-60",
            /*
             * Vedlejší údaj bez podkladu (FE-27). Výchozí stav je
             * tlumený, barvu má jen nastavené opakování.
             */
            "hover:bg-surface-hover",
            isWithoutRepeat
              ? "text-foreground-muted hover:text-foreground"
              : "text-accent",
          )}
        >
          <Repeat size={12} aria-hidden="true" />
          {/*
           * „Neopakovat“ je výchozí stav – na úzkém řádku stačí ikona se
           * šipkou (popis je v `title`), aby se datum a opakování vešly
           * vedle sebe. Nastavené opakování je vidět vždy.
           */}
          <span className={cn(isWithoutRepeat && "hidden @lg/main:inline")}>
            {selectedLabel}
          </span>
          <ChevronDown size={12} aria-hidden="true" className="opacity-60" />
        </button>
      )}
    >
      {(close) => (
        <OptionList
          compact
          ariaLabel="Opakování"
          options={repeats}
          value={value}
          onChange={(next) => {
            onChange(next);
            close();
          }}
        />
      )}
    </InlinePicker>
  );
}
