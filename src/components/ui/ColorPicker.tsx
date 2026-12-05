"use client";

import { DEFAULT_COLORS } from "@/lib/defaultColors";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";
import { getColorName } from "@/lib/colorNames";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;

  label?: string;
  // V dílčím pohledu okna nadpis „Barva“ nahrazuje nadpis okna.
  legendHidden?: boolean;
  disabled?: boolean;
}

export function ColorPicker({
  value,
  onChange,
  label = "Barva",
  legendHidden = false,
  disabled = false,
}: ColorPickerProps) {
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3">
      <legend
        className={cn(
          "text-sm font-extrabold text-foreground-muted",
          legendHidden && "sr-only",
        )}
      >
        {label}
      </legend>

      <div
        className="
          grid min-w-0
          grid-cols-[repeat(auto-fit,minmax(2.75rem,2.75rem))]
          justify-center
          gap-2
        "
      >
        {DEFAULT_COLORS.map((itemColor) => {
          const isSelected = value.toLowerCase() === itemColor.toLowerCase();

          return (
            <button
              key={itemColor}
              type="button"
              onClick={() => onChange(itemColor)}
              aria-label={getColorName(itemColor)}
              title={getColorName(itemColor)}
              aria-pressed={isSelected}
              className={cn(
                "group",
                "flex size-11 shrink-0",
                "items-center justify-center",
                "rounded-full",

                "transition-[background-color,box-shadow,opacity]",
                "focus-visible:outline-none",
                "focus-visible:ring-2",
                "focus-visible:ring-inset",
                "focus-visible:ring-focus-ring",

                "disabled:cursor-not-allowed",
                "disabled:opacity-50",

                isSelected
                  ? [
                      "bg-primary-subtle",
                      "ring-2",
                      "ring-inset",
                      "ring-primary",
                    ]
                  : "hover:bg-surface-hover",
              )}
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: displayColor(itemColor) }}
                className={cn(
                  "block size-8 rounded-full",
                  "transition-[transform,opacity]",

                  isSelected
                    ? "opacity-100"
                    : [
                        "opacity-80",
                        "group-hover:scale-105",
                        "group-hover:opacity-100",
                      ],
                )}
              />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
