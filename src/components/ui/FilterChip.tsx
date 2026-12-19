import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

interface FilterChipProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  tone?: "default" | "warning";

  // Obrázek před popiskem, např. mini avatar člena (NEW-8 S6).
  leading?: ReactNode;
}

export function FilterChip({
  label,
  count,
  active,
  onClick,
  tone = "default",
  leading,
}: FilterChipProps) {
  return (
    // Přepínač (zapnuto/vypnuto) – kombinuje se s ostatními filtry.
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center whitespace-nowrap rounded-full px-3",
        leading && "gap-1.5 pl-1.5",
        TEXT.caption,
        "font-bold transition-colors",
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
      {leading}

      {label}

      <span className="ml-1 opacity-60">{count}</span>
    </button>
  );
}
