"use client";

import { cn } from "@/lib/utils";

/**
 * Vypínač zapnuto / vypnuto (MOD1a) – jeden vzhled v celé aplikaci.
 * Vlastní text nemá, jméno a popis bere z textu vedle sebe
 * (`ariaLabelledBy`, `ariaDescribedBy`), nebo z `ariaLabel`.
 */
export default function Switch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 rounded-full",
        "transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
        "disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-surface-active",
        className,
      )}
    >
      {/* Jezdec: vypnuto vlevo, zapnuto vpravo. */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-1 top-1 size-5 rounded-full bg-primary-foreground shadow-raised",
          "transition-transform duration-200",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}
