"use client";

import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Zaškrtávátko ve stylu aplikace (FE-27). Nativní `<input>` zůstává
 * (klávesnice, čtečky, klik na popisek), jen je průhledný a vzhled
 * kreslí čtvereček pod ním: zaoblený, bez rámečku, podklad jako pole,
 * zaškrtnutý fialově s bílou fajfkou. `indeterminate` = část vybraná.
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
        // Fokus z klávesnice na skrytém poli se ukáže na čtverečku.
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus-ring",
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
