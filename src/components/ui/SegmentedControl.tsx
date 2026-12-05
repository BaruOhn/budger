"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;

  // Zvýraznění vybrané volby: příjem zeleně (rozhodnutí 19), jinak běžně.
  tone?: "default" | "success";

  disabled?: boolean;
  title?: string;
}

/**
 * Přepínač mezi několika volbami (MOD1a) – Výdaj / Příjem, 6 / 12 měsíců,
 * seznam / mřížka. Vybraná volba je světlá „pilulka“ na šedém podkladu.
 * `fullWidth` rozdělí šířku rovným dílem (formuláře v oknech).
 */
export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  disabled = false,
  fullWidth = false,
  className,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "flex rounded-full bg-surface-subtle p-1",
        fullWidth ? "w-full" : "w-fit",
        className,
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;

        const isDisabled = disabled || option.disabled;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            disabled={isDisabled}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-full text-sm font-bold transition-[background-color,color,box-shadow]",
              fullWidth ? "flex-1 py-2.5" : "px-4 py-1.5",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
              "disabled:cursor-not-allowed disabled:opacity-50",
              isActive
                ? option.tone === "success"
                  ? "bg-success-subtle text-success shadow-sm"
                  : "bg-surface text-foreground shadow-sm"
                : "text-foreground-muted enabled:hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
