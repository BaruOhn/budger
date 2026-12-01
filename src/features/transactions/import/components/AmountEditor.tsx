import AmountInput from "@/components/ui/AmountInput";
import { cn } from "@/lib/utils";
import type { TransactionType } from "../types";

interface AmountEditorProps {
  value: string;
  type: TransactionType;
  disabled: boolean;
  onAmountChange: (value: string) => void;
  onTypeChange: (type: TransactionType) => void;
}

export function AmountEditor({
  value,
  type,
  disabled,
  onAmountChange,
  onTypeChange,
}: AmountEditorProps) {
  const isExpense = type === "expense";

  const toggleType = () => {
    onTypeChange(isExpense ? "income" : "expense");
  };

  return (
    <div className="flex flex-col gap-1 md:items-end">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={toggleType}
          title={isExpense ? "Změnit na příjem" : "Změnit na výdaj"}
          aria-label={isExpense ? "Změnit na příjem" : "Změnit na výdaj"}
          className={cn(
            "flex size-6 items-center justify-center",
            "rounded-full text-lg font-bold",
            "transition-colors",
            "disabled:cursor-not-allowed",
            "disabled:opacity-50",

            // Výdaj běžnou barvou, zelená jen pro příjem (rozhodnutí 19).
            isExpense
              ? "text-foreground hover:bg-surface-hover"
              : "text-success hover:bg-success-subtle",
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

            isExpense ? "text-foreground" : "text-success",
          )}
        />

        <span
          className={cn(
            "ml-1 text-sm font-bold",
            isExpense ? "text-foreground-muted" : "text-success/70",
          )}
        >
          Kč
        </span>
      </div>
    </div>
  );
}
