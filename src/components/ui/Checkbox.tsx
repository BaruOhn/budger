"use client";

import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Vykreslí zaškrtávátko ve stylu aplikace.
 *
 * @param indeterminate Část položek je vybraná.
 */
export default function Checkbox({
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
  ariaLabel,
  title,
  className,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: () => void;
  ariaLabel?: string;
  title?: string;
  className?: string;
}) {
  const filled = checked || indeterminate;

  return (
    <span
      className={cn(
        "relative inline-flex size-5 shrink-0 items-center justify-center rounded-small",
        "transition-colors",
        // Fokus na průhledném poli ukážeme na čtverečku.
        "has-focus-visible:ring-4 has-focus-visible:ring-focus-ring/20",
        filled
          ? "bg-primary text-primary-foreground"
          : "bg-surface-active text-transparent",
        !disabled && !filled && "hover:bg-surface-hover",
        disabled && "opacity-40",
        className,
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        aria-label={ariaLabel}
        title={title}
        ref={(element) => {
          if (element) {
            element.indeterminate = indeterminate;
          }
        }}
        className="absolute inset-0 m-0 cursor-pointer appearance-none rounded-small opacity-0 disabled:cursor-not-allowed"
      />

      {indeterminate ? (
        <Minus size={14} strokeWidth={3} aria-hidden="true" />
      ) : (
        <Check size={14} strokeWidth={3} aria-hidden="true" />
      )}
    </span>
  );
}
