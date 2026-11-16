import type { InputHTMLAttributes } from "react";

import { sanitizeAmountInput } from "@/lib/amount";
import { cn } from "@/lib/utils";

interface AmountInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "inputMode" | "value" | "onChange"
> {
  // Text v poli; na číslo se převádí až při odeslání (`parseAmountInput`).
  value: string;
  onValueChange: (value: string) => void;
}

/**
 * Pole pro zadání částky. Je textové, takže přijme desetinnou čárku
 * i tečku; `inputMode="decimal"` na mobilu otevře číselnou klávesnici.
 *
 * Velikost písma určuje volající přes `className` (např. `text-3xl`).
 */
export default function AmountInput({
  value,
  onValueChange,
  className,
  placeholder = "0",
  ...props
}: AmountInputProps) {
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(event) =>
        onValueChange(sanitizeAmountInput(event.target.value))
      }
      placeholder={placeholder}
      className={cn(
        "w-full bg-transparent text-right font-black text-foreground",
        "outline-none placeholder:text-foreground-disabled",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}
