import type { ReactNode } from "react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

interface FilterChipProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  tone?: "default" | "warning";

  // Např. mini avatar člena.
  leading?: ReactNode;
}

export default function FilterChip({
  label,
  count,
  active,
  onClick,
  tone = "default",
  leading,
}: FilterChipProps) {
  return (
    // Přepínač, protože se filtry kombinují (ne výběr jednoho).
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center whitespace-nowrap rounded-full px-3",
        leading && "gap-1.5 pl-1.5",
        TEXT.caption,
        "font-bold transition-colors",
        active
          ? ["bg-primary text-primary-foreground", FOCUS_RING.lineOnPrimary]
          : FOCUS_RING.line,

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
