"use client";

import type { ReactNode } from "react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;

  // Zvýraznění vybrané volby: příjem zeleně (rozhodnutí 19), jinak běžně.
  tone?: "default" | "success";

  disabled?: boolean;
  title?: string;

  // Jméno volby, která má jen ikonu (seznam / mřížka) – zároveň užší pilulka.
  ariaLabel?: string;
}

/**
 * Přepínač mezi několika volbami (MOD1a) – Výdaj / Příjem, 6 / 12 měsíců,
 * seznam / mřížka. Vybraná volba je světlá „pilulka“ na šedém podkladu.
 * `fullWidth` rozdělí šířku rovným dílem (formuláře v oknech). Používají
 * ho okna i stránky (MOD1e), vlastní kopie přepínače už v kódu nejsou.
 */
export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  disabled = false,
  fullWidth = false,
  size = "md",
  className,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  disabled?: boolean;
  fullWidth?: boolean;
  /*
   * `sm`: výška 36 px jako filtrační čipy a hledání (lišta filtrů
   * kontroly importu), menší písmo. Výchozí `md` je pro okna a stránky.
   */
  size?: "sm" | "md";
  className?: string;
}) {
  const isSmall = size === "sm";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "flex rounded-full bg-surface-subtle",
        isSmall ? "h-9 p-0.5" : "p-1",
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
            title={option.title ?? option.ariaLabel}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center justify-center rounded-full transition-[background-color,color,box-shadow]",
              isSmall
                ? [TEXT.caption, "whitespace-nowrap px-3 font-bold"]
                : [
                    TEXT.strong,
                    fullWidth
                      ? "flex-1 py-2.5"
                      : option.ariaLabel
                        ? "px-2.5 py-1.5"
                        : "px-4 py-1.5",
                  ],
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
              "disabled:cursor-not-allowed disabled:opacity-50",
              isActive
                ? option.tone === "success"
                  ? "bg-success-subtle text-success shadow-raised"
                  : "bg-surface text-foreground shadow-raised"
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
