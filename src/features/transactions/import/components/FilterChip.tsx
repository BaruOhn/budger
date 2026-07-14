import { cn } from "@/lib/utils";

interface FilterChipProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  tone?:
    | "default"
    | "warning"
    | "expense"
    | "income";
}

export function FilterChip({
  label,
  count,
  active,
  onClick,
  tone = "default",
}: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "whitespace-nowrap rounded-full px-3 py-1.5",
        "text-xs font-bold transition-colors",

        active &&
          "bg-primary text-primary-foreground",

        !active &&
          tone === "warning" &&
          "bg-warning-subtle text-warning hover:bg-warning-subtle",

        !active &&
          tone === "expense" &&
          "bg-danger-subtle text-danger hover:bg-danger-subtle",

        !active &&
          tone === "income" &&
          "bg-success-subtle text-success hover:bg-success-subtle",

        !active &&
          tone === "default" &&
          [
            "bg-surface-subtle",
            "text-foreground-muted",
            "hover:bg-surface-hover",
            "hover:text-foreground",
          ],
      )}
    >
      {label}

      <span className="ml-1 text-[10px] opacity-60">
        {count}
      </span>
    </button>
  );
}