import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";

interface TagBadgeProps {
  label: string;
  color: string;

  // `xs` pro přiřazené štítky v řádku importu (MOD1c2).
  size?: "xs" | "sm" | "md";

  archived?: boolean;

  className?: string;

  /*
   * Umožní přizpůsobit barvu otvoru
   * okolnímu povrchu komponenty.
   */
  holeClassName?: string;
}

export default function TagBadge({
  label,
  color,
  size = "sm",
  archived = false,
  className,
  holeClassName,
}: TagBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full",
        "items-center rounded-full",
        "font-extrabold",
        "text-primary-foreground",

        size === "xs" && [
          "min-h-5 gap-1.5",
          "py-0.5 pl-2 pr-2.5",
          "text-[11px]",
        ],

        size === "sm" && ["min-h-7 gap-2", "py-1 pl-2.5 pr-3", "text-xs"],

        size === "md" && ["min-h-9 gap-2.5", "py-2 pl-3 pr-4", "text-sm"],

        archived && "opacity-70",

        className,
      )}
      style={{ backgroundColor: displayColor(color) }}
    >
      <span
        aria-hidden="true"
        className={cn(
          "shrink-0 rounded-full",
          "bg-surface",

          size === "xs" && "size-1",
          size === "sm" && "size-1.5",
          size === "md" && "size-2",

          holeClassName,
        )}
      />

      <span className="truncate">{label}</span>
    </span>
  );
}
