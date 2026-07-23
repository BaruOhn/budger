import { cn } from "@/lib/utils";

interface TagBadgeProps {
  label: string;
  color: string;

  size?: "sm" | "md";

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
        "relative inline-flex",
        "max-w-full items-center",
        "[clip-path:polygon(14px_0,100%_0,100%_100%,14px_100%,0_50%)]",

        size === "sm" && ["min-h-7", "py-1 pl-7 pr-3"],

        size === "md" && [
          "min-h-9",
          "py-2 pl-9 pr-4",
          "[clip-path:polygon(18px_0,100%_0,100%_100%,18px_100%,0_50%)]",
        ],

        archived && "opacity-70",

        className,
      )}
      style={{
        backgroundColor: color,
      }}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-1/2",
          "-translate-y-1/2",
          "rounded-full",
          "bg-surface",

          size === "sm" && "left-2.5 size-1.5",

          size === "md" && "left-3 size-2",

          holeClassName,
        )}
      />

      <span
        className={cn(
          "truncate font-extrabold",
          "text-primary-foreground",

          size === "sm" && "text-xs",

          size === "md" && "text-sm",
        )}
      >
        {label}
      </span>
    </span>
  );
}
