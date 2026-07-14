import { Repeat } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ImportReviewRepeatOption,
  RepeatValue,
} from "../types";

interface RepeatPickerProps {
  value: RepeatValue;
  repeats: ImportReviewRepeatOption[];
  disabled: boolean;
  onChange: (value: RepeatValue) => void;
}

export function RepeatPicker({
  value,
  repeats,
  disabled,
  onChange,
}: RepeatPickerProps) {
  const isWithoutRepeat = value === "none";

  return (
    <label
      className={cn(
        "flex items-center gap-1",
        "rounded-3xl px-1.5 py-0.5",
        "font-bold transition-colors",

        isWithoutRepeat
          ? "bg-primary-subtle text-primary"
          : "bg-accent/10 text-accent",

        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer",
      )}
    >
      <Repeat size={12} />

      <select
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(
            event.target.value as RepeatValue,
          )
        }
        className="
          cursor-pointer
          appearance-none
          bg-transparent
          outline-none
          disabled:cursor-not-allowed
        "
      >
        {repeats.map((repeat) => (
          <option
            key={repeat.value}
            value={repeat.value}
          >
            {repeat.label}
          </option>
        ))}
      </select>
    </label>
  );
}