"use client";

import { ChevronDown } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList, { type OptionListItem } from "@/components/ui/OptionList";
import { cn } from "@/lib/utils";

import {
  FIELD_SURFACE_CLASS_NAME,
  useFieldControlProps,
  useFieldLabelId,
} from "./field-control";

/**
 * Výběr se vzhledem pole a nabídkou ve stylu aplikace – náhrada
 * nativního `<select>`, jehož systémový seznam nejde nastylovat.
 * Plocha je stejná jako ostatní pole (popisek a chybu dodá `Field`),
 * nabídka pod ní je stejně široká a používá `OptionList`.
 *
 * Pro stránky (import, nastavení). V oknech se výběr otevírá jako
 * dílčí pohled přes `PickerTile` (rozhodnutí 25).
 */
export default function SelectField<T extends string>({
  value,
  options,
  onChange,
  placeholder = "Vybrat",
  disabled = false,
  menuLabel,
}: {
  value: T | "";
  options: readonly OptionListItem<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  // Jméno nabídky pro čtečky.
  menuLabel: string;
}) {
  const fieldProps = useFieldControlProps({});

  const labelId = useFieldLabelId();

  const selected = options.find((option) => option.value === value);

  return (
    <InlinePicker
      label={menuLabel}
      matchTriggerWidth
      triggerId={fieldProps.id}
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          aria-describedby={fieldProps["aria-describedby"]}
          aria-labelledby={labelId}
          type="button"
          disabled={disabled}
          className={cn(
            FIELD_SURFACE_CLASS_NAME,
            "flex items-center justify-between gap-3 text-left hover:bg-surface-hover",
          )}
        >
          <span
            className={cn("truncate", !selected && "text-foreground-disabled")}
          >
            {selected?.label ?? placeholder}
          </span>

          <ChevronDown
            size={20}
            aria-hidden="true"
            className="shrink-0 text-foreground-muted"
          />
        </button>
      )}
    >
      {(close) => (
        <OptionList
          compact
          ariaLabel={menuLabel}
          options={options}
          value={value as T}
          onChange={(next) => {
            onChange(next);
            close();
          }}
        />
      )}
    </InlinePicker>
  );
}
