import {
  ChevronDown,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImportReviewCategoryOption } from "../types";

interface CategoryPickerProps {
  value: string;
  categories: ImportReviewCategoryOption[];
  missing: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function CategoryPicker({
  value,
  categories,
  missing,
  disabled,
  onChange,
}: CategoryPickerProps) {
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
        className={cn(
          "mr-2 shrink-0",
          missing ? "opacity-100" : "opacity-50",
        )}
      />

      <select
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={cn(
          "w-full appearance-none",
          "bg-transparent pr-6 outline-none",
          "cursor-pointer",
          "disabled:cursor-not-allowed",
        )}
      >
        <option value="">
          {missing
            ? "Vyberte kategorii!"
            : "Bez kategorie"}
        </option>

        {categories.map((category) => (
          <option
            key={category.value}
            value={category.value}
          >
            {category.label}
          </option>
        ))}
      </select>

      <ChevronDown
        size={12}
        className="pointer-events-none absolute right-2.5 opacity-50"
      />
    </label>
  );
}