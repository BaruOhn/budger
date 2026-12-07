import { cn } from "@/lib/utils";

interface FilterChipProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  tone?: "default" | "warning";
}

export function FilterChip({
  label,
  count,
  active,
  onClick,
  tone = "default",
}: FilterChipProps) {
  return (
    // Přepínač (zapnuto/vypnuto) – kombinuje se s ostatními filtry.
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 whitespace-nowrap rounded-full px-3",
        "text-xs font-bold transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",

        active && "bg-primary text-primary-foreground",

        !active &&
          tone === "warning" &&
          "bg-attention-field text-attention-strong hover:bg-attention-field-hover",

        !active &&
          tone === "default" && [
            "bg-surface-subtle",
            "text-foreground-muted",
            "hover:bg-surface-hover",
            "hover:text-foreground",
          ],
      )}
    >
      {label}

      <span className="ml-1 text-[10px] opacity-60">{count}</span>
    </button>
  );
}
