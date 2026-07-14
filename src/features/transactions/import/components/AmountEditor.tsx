import { cn } from "@/lib/utils";
import type { ImportTransactionType } from "../types";

interface AmountEditorProps {
  value: string;
  type: ImportTransactionType;
  disabled: boolean;
  onAmountChange: (value: string) => void;
  onTypeChange: (
    type: ImportTransactionType,
  ) => void;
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
    onTypeChange(
      isExpense ? "income" : "expense",
    );
  };

  return (
    <div className="flex flex-col gap-1 md:items-end">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={toggleType}
          title={
            isExpense
              ? "Změnit na příjem"
              : "Změnit na výdaj"
          }
          aria-label={
            isExpense
              ? "Změnit na příjem"
              : "Změnit na výdaj"
          }
          className={cn(
            "flex size-6 items-center justify-center",
            "rounded-full text-lg font-bold",
            "transition-colors",
            "disabled:cursor-not-allowed",
            "disabled:opacity-50",

            isExpense
              ? "text-danger hover:bg-danger-subtle"
              : "text-success hover:bg-success-subtle",
          )}
        >
          {isExpense ? "−" : "+"}
        </button>

        <input
          type="text"
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={(event) =>
            onAmountChange(event.target.value)
          }
          aria-label="Částka transakce"
          className={cn(
            "w-24 rounded-3xl bg-transparent px-1",
            "text-right text-xl font-black",
            "outline-none transition-colors",
            "hover:bg-surface-hover",
            "focus:bg-surface-hover",
            "disabled:cursor-not-allowed",
            "disabled:opacity-60",

            isExpense
              ? "text-danger"
              : "text-success",
          )}
        />

        <span
          className={cn(
            "ml-1 text-sm font-bold",
            isExpense
              ? "text-danger/70"
              : "text-success/70",
          )}
        >
          Kč
        </span>
      </div>
    </div>
  );
}