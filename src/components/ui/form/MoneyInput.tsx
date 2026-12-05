"use client";

import type { ComponentProps } from "react";

import AmountInput from "@/components/ui/AmountInput";
import { cn } from "@/lib/utils";

import {
  FIELD_SURFACE_WITHIN_CLASS_NAME,
  useFieldControlProps,
  useFieldLabelId,
} from "./fieldControl";

/**
 * Částka v korunách (MOD1f): plocha je `<label>` s „Kč“ a polem vedle
 * sebe, takže kliknutí kamkoli – i na „Kč“ – zaměří pole nativně.
 * Jméno pole je popisek nad plochou (`aria-labelledby`), nebo vlastní
 * `aria-label` (limity kategorií rozpočtu), „Kč“ se do něj nepočítá.
 *
 * Velikost písma nastavuje `className` na ploše (např. `text-3xl`),
 * „Kč“ i číslo ji zdědí. `compact` je nižší plocha v seznamu limitů.
 */
export default function MoneyInput({
  className,
  compact = false,
  "aria-label": ariaLabel,
  ...props
}: ComponentProps<typeof AmountInput> & { compact?: boolean }) {
  const fieldProps = useFieldControlProps(props);

  const labelId = useFieldLabelId();

  return (
    <label
      className={cn(
        FIELD_SURFACE_WITHIN_CLASS_NAME,
        "flex cursor-text items-center gap-3 font-black",
        compact && "min-h-12 px-3 text-base",
        className,
      )}
    >
      <span aria-hidden="true" className="shrink-0 text-foreground-muted">
        Kč
      </span>

      <AmountInput
        {...props}
        {...fieldProps}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : labelId}
        className="min-w-0 flex-1 self-stretch"
      />
    </label>
  );
}
