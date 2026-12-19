"use client";

import { DEFAULT_COLORS } from "@/lib/defaultColors";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";
import { getColorName } from "@/lib/colorNames";
import { TEXT } from "@/components/ui/typography";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;

  label?: string;
  // V dílčím pohledu okna nadpis „Barva“ nahrazuje nadpis okna.
  legendHidden?: boolean;
  disabled?: boolean;

  /*
   * Barvy navíc za paletou (písmo avatara: tmavá a světlá). Zobrazí se
   * přesně, bez ztmavení pro světlý motiv, a s jemným obrysem – světlá
   * by jinak na světlém podkladu splynula (a tmavá na tmavém).
   */
  extraColors?: readonly { value: string; name: string }[];
}

export function ColorPicker({
  value,
  onChange,
  label = "Barva",
  legendHidden = false,
  disabled = false,
  extraColors = [],
}: ColorPickerProps) {
  const options = [
    ...DEFAULT_COLORS.map((color) => ({
      value: color,
      name: getColorName(color),
      display: displayColor(color),
      outlined: false,
    })),
    ...extraColors.map((color) => ({
      value: color.value,
      name: color.name,
      display: color.value,
      outlined: true,
    })),
  ];

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3">
      <legend
        className={cn(
          TEXT.strong,
          "text-foreground-muted",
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
        {options.map((option) => {
          const isSelected = value.toLowerCase() === option.value.toLowerCase();

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-label={option.name}
              title={option.name}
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
                style={{ backgroundColor: option.display }}
                className={cn(
                  "block size-8 rounded-full",
                  "transition-[transform,opacity]",
                  option.outlined && "ring-1 ring-inset ring-border",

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
