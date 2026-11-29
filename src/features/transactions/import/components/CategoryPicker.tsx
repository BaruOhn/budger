import { ChevronDown, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ImportReviewCategoryOption,
  ImportReviewSavingsGoalOption,
  TransactionType,
} from "../types";
import { SavingsGoalOptions } from "./SavingsGoalOptions";

interface CategoryPickerProps {
  value: string;
  categories: ImportReviewCategoryOption[];
  // Cíle spoření nabízené pod kategoriemi (vklad / výběr podle směru).
  savingsGoals: ImportReviewSavingsGoalOption[];
  direction: TransactionType;
  missing: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function CategoryPicker({
  value,
  categories,
  savingsGoals,
  direction,
  missing,
  disabled,
  onChange,
}: CategoryPickerProps) {
  const categoryOptions = categories.map((category) => (
    <option key={category.value} value={category.value}>
      {category.label}
    </option>
  ));

  return (
    <label
      className={cn(
        "relative flex h-8 items-center",
        "rounded-3xl border px-2.5",
        "text-xs font-bold",
        "transition-[background-color,border-color]",

        missing
          ? [
              "border-warning/20",
              "bg-warning-subtle",
              "text-warning",
              "hover:border-warning",
            ]
          : [
              "border-border",
              "bg-surface-subtle",
              "text-foreground",
              "hover:bg-surface-hover",
            ],

        disabled && "opacity-60",
      )}
    >
      <Tag
        size={12}
        className={cn("mr-2 shrink-0", missing ? "opacity-100" : "opacity-50")}
      />

      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Kategorie nebo cíl spoření"
        className={cn(
          "w-full appearance-none",
          "bg-transparent pr-6 outline-none",
          "cursor-pointer",
          "disabled:cursor-not-allowed",
        )}
      >
        <option value="">
          {missing ? "Vyberte kategorii!" : "Bez kategorie"}
        </option>

        {/* Skupiny jen tehdy, když jsou i cíle – jinak seznam jako dřív. */}
        {savingsGoals.length > 0 ? (
          <optgroup label="Kategorie">{categoryOptions}</optgroup>
        ) : (
          categoryOptions
        )}

        <SavingsGoalOptions goals={savingsGoals} direction={direction} />
      </select>

      <ChevronDown
        size={12}
        className="pointer-events-none absolute right-2.5 opacity-50"
      />
    </label>
  );
}
