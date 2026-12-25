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
 * Vykreslí výběr se vzhledem pole místo nativního `<select>`, jehož systémový
 * seznam nejde nastylovat.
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
          data-invalid={fieldProps["aria-invalid"] ? "true" : undefined}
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
