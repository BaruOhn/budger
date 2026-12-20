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
 * Částka v korunách (MOD1f): plocha je `<label>` s „Kč“ a polem vedle
 * sebe, takže kliknutí kamkoli – i na „Kč“ – zaměří pole nativně.
 * Jméno pole je popisek nad plochou (`aria-labelledby`), nebo vlastní
 * `aria-label` (limity kategorií rozpočtu), „Kč“ se do něj nepočítá.
 *
 * Velikost písma je ve všech oknech stejná (`TEXT.display`), „Kč“ i číslo
 * ji zdědí. `compact` je nižší plocha v seznamu limitů.
 *
 * `negative` (výdaj) ukáže „−“ těsně před číslem (MOD1b). Pole je proto
 * jen tak široké jako jeho obsah (`ch` + číslice stejné šířky), volné
 * místo vlevo je dál součástí popisku a kliknutí do něj zaměří pole.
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

  // Šířka podle obsahu: zadaná částka, jinak zástupný text („0“).
  const characters = Math.max(
    props.value.length || (props.placeholder ?? "0").length,
    1,
  );

  return (
    <label
      className={cn(
        FIELD_SURFACE_WITHIN_CLASS_NAME,
        "flex cursor-text items-center gap-3",
        // Jedna velikost částky ve všech oknech (rozhodnutí 25).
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
