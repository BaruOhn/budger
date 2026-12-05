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
          className={cn(
            "flex items-center gap-1 rounded-3xl px-1.5 py-0.5",
            "font-bold transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            "disabled:cursor-not-allowed disabled:opacity-60",
            isWithoutRepeat
              ? "bg-primary-subtle text-primary"
              : "bg-accent/10 text-accent",
          )}
        >
          <Repeat size={12} aria-hidden="true" />
          {selectedLabel}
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
