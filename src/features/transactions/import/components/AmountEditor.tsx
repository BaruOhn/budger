import AmountInput from "@/components/ui/AmountInput";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

import type { TransactionType } from "../types";

type Tone = "expense" | "income" | "savings";

// Barva jako v seznamu transakcí: výdaj běžnou barvou, příjem zeleně, spoření modře.
function getTone(type: TransactionType, savings: boolean): Tone {
  if (savings) {
    return "savings";
  }

  return type === "expense" ? "expense" : "income";
}

function typeLabel(type: TransactionType, savings: boolean): string {
  if (savings) {
    return type === "expense" ? "Vklad" : "Výběr";
  }

  return type === "expense" ? "Výdaj" : "Příjem";
}

export const EDITABLE_TEXT_CLASS =
  "underline decoration-dashed decoration-1 decoration-foreground-muted/50 underline-offset-[5px]";

const TONE_TEXT: Record<Tone, string> = {
  expense: "text-foreground",
  income: "text-success",
  savings: "text-info",
};

interface AmountFieldProps {
  value: string;
  type: TransactionType;

  // Řádek je vklad do cíle nebo výběr z něj (má zvolený cíl spoření).
  savings: boolean;
  disabled: boolean;
  onAmountChange: (value: string) => void;
}

export function AmountField({
  value,
  type,
  savings,
  disabled,
  onAmountChange,
}: AmountFieldProps) {
  const tone = getTone(type, savings);

  return (
    <label
      className={cn(
        "-mr-2 flex items-center gap-1 rounded-inner px-2 py-0.5",
        "transition-[background-color,box-shadow]",
        "hover:bg-surface-hover",
        "focus-within:bg-surface-hover focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus-ring/60",
        disabled ? "cursor-not-allowed" : "cursor-text",
      )}
    >
      <span className={cn(TEXT.heading, "tabular-nums", TONE_TEXT[tone])}>
        {type === "expense" ? "−" : "+"}
      </span>

      <span
        className={cn(TEXT.heading, "inline-grid min-w-[2ch] tabular-nums")}
      >
        <span
          aria-hidden="true"
          className="invisible col-start-1 row-start-1 whitespace-pre"
        >
          {value || "0"}
        </span>

        <AmountInput
          size={1}
          value={value}
          disabled={disabled}
          onValueChange={onAmountChange}
          aria-label="Částka transakce"
          className={cn(
            "col-start-1 row-start-1 min-w-0 bg-transparent outline-none",
            EDITABLE_TEXT_CLASS,
            TONE_TEXT[tone],
          )}
        />
      </span>

      <span className={cn(TEXT.strong, "text-foreground-muted")}>Kč</span>
    </label>
  );
}

interface TypeSwitchProps {
  type: TransactionType;
  savings: boolean;
  disabled: boolean;
  onTypeChange: (type: TransactionType) => void;
}

export function TypeSwitch({
  type,
  savings,
  disabled,
  onTypeChange,
}: TypeSwitchProps) {
  const tone = getTone(type, savings);

  const options: { value: TransactionType; sign: string }[] = [
    { value: "expense", sign: "−" },
    { value: "income", sign: "+" },
  ];

  return (
    /*
     * Vzhled přebíráme ze `SegmentedControl`, ten ale neumí barvu podle typu
     * řádku ani výšku 32 px, kterou mají ostatní prvky řádku.
     */
    <div
      role="group"
      aria-label="Typ transakce"
      className={cn(
        "flex h-8 shrink-0 rounded-full bg-surface-subtle p-0.5",
        disabled && "opacity-60",
      )}
    >
      {options.map((option) => {
        const isActive = option.value === type;
        const label = typeLabel(option.value, savings);

        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={isActive}
            aria-label={label}
            title={label}
            onClick={() => {
              if (!isActive) {
                onTypeChange(option.value);
              }
            }}
            className={cn(
              TEXT.strong,
              "flex w-8 items-center justify-center rounded-full leading-none",
              "transition-[background-color,color,box-shadow]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              "disabled:cursor-not-allowed",
              isActive
                ? ["bg-(--row-field-active) shadow-raised", TONE_TEXT[tone]]
                : "text-foreground-muted enabled:hover:text-foreground",
            )}
          >
            {option.sign}
          </button>
        );
      })}
    </div>
  );
}
