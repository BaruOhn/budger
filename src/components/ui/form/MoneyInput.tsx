"use client";

import type { ComponentProps } from "react";

import AmountInput from "@/components/ui/AmountInput";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import {
  FIELD_SURFACE_WITHIN_CLASS_NAME,
  useFieldControlProps,
  useFieldLabelId,
} from "./field-control";

/**
 * Vykreslí velké pole částky v korunách.
 *
 * Plocha je `<label>`, takže kliknutí kamkoli, i na „Kč“, zaměří pole.
 * Pole je jen tak široké jako jeho obsah, aby se „−“ u výdaje drželo
 * těsně u čísla.
 *
 * @param compact Nižší plocha pro seznam limitů rozpočtu.
 * @param negative Ukáže „−“ před číslem (výdaj).
 */
export default function MoneyInput({
  className,
  compact = false,
  negative = false,
  "aria-label": ariaLabel,
  ...props
}: ComponentProps<typeof AmountInput> & {
  compact?: boolean;
  negative?: boolean;
}) {
  const fieldProps = useFieldControlProps(props);
  const labelId = useFieldLabelId();

  const characters = Math.max(
    props.value.length || (props.placeholder ?? "0").length,
    1,
  );

  return (
    <label
      className={cn(
        FIELD_SURFACE_WITHIN_CLASS_NAME,
        "flex cursor-text items-center gap-3",
        compact ? "min-h-12 px-3 font-black" : TEXT.display,
        className,
      )}
    >
      <span aria-hidden="true" className="shrink-0 text-foreground-muted">
        Kč
      </span>

      <span className="flex min-w-0 flex-1 items-center justify-end self-stretch">
        {negative && (
          <span aria-hidden="true" className="shrink-0 pr-1">
            −
          </span>
        )}

        <AmountInput
          {...props}
          {...fieldProps}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabel ? undefined : labelId}
          className="min-w-0 max-w-full self-stretch tabular-nums"
          style={{ width: `${characters + 0.5}ch` }}
        />
      </span>
    </label>
  );
}
