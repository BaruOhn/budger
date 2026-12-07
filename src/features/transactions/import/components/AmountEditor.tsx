import AmountInput from "@/components/ui/AmountInput";
import { cn } from "@/lib/utils";
import type { TransactionType } from "../types";

interface AmountEditorProps {
  value: string;
  type: TransactionType;

  // Řádek je vklad do cíle nebo výběr z něj (má zvolený cíl spoření).
  savings: boolean;

  disabled: boolean;
  onAmountChange: (value: string) => void;
  onTypeChange: (type: TransactionType) => void;
}

// Popisek tlačítka znaménka: co se z řádku stane po kliknutí.
function toggleLabel(isExpense: boolean, savings: boolean): string {
  if (savings) {
    return isExpense
      ? "Změnit na výběr ze spoření"
      : "Změnit na vklad do spoření";
  }

  return isExpense ? "Změnit na příjem" : "Změnit na výdaj";
}

export function AmountEditor({
  value,
  type,
  savings,
  disabled,
  onAmountChange,
  onTypeChange,
}: AmountEditorProps) {
  const isExpense = type === "expense";

  const toggleType = () => {
    onTypeChange(isExpense ? "income" : "expense");
  };

  const label = toggleLabel(isExpense, savings);

  /*
   * Barva částky jako v seznamu transakcí: výdaj běžnou barvou,
   * příjem zeleně (rozhodnutí 19), vklad a výběr modře (SAV-4).
   * Znaménko dál říká, jak se mění volné peníze.
   */
  const tone = savings ? "savings" : isExpense ? "expense" : "income";

  return (
    <div className="flex flex-col gap-1 md:items-end">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={toggleType}
          title={label}
          aria-label={label}
          className={cn(
            "flex size-6 items-center justify-center",
            "rounded-full text-lg font-bold",
            "transition-colors",
            "disabled:cursor-not-allowed",
            "disabled:opacity-50",

            tone === "expense" && "text-foreground hover:bg-surface-hover",
            tone === "income" && "text-success hover:bg-success-subtle",
            tone === "savings" && "text-info hover:bg-info-subtle",
          )}
        >
          {isExpense ? "−" : "+"}
        </button>

        <AmountInput
          value={value}
          disabled={disabled}
          onValueChange={onAmountChange}
          aria-label="Částka transakce"
          className={cn(
            "w-24 rounded-3xl px-1 text-xl transition-colors",
            "hover:bg-surface-hover",
            "focus:bg-surface-hover",

            tone === "expense" && "text-foreground",
            tone === "income" && "text-success",
            tone === "savings" && "text-info",
          )}
        />

        <span
          className={cn(
            "ml-1 text-sm font-bold",
            tone === "expense" && "text-foreground-muted",
            tone === "income" && "text-success/70",
            tone === "savings" && "text-info/70",
          )}
        >
          Kč
        </span>
      </div>
    </div>
  );
}
