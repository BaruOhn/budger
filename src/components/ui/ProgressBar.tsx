import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/display-color";

type ProgressTone = "default" | "success" | "danger" | "muted";

const TONES: Record<ProgressTone, string> = {
  default: "bg-primary",
  success: "bg-success",
  danger: "bg-danger",
  muted: "bg-foreground-muted",
};

export default function ProgressBar({
  value,
  tone = "default",
  color,
  className,
}: {
  value: number;
  tone?: ProgressTone;

  // Barva kategorie; má přednost před tónem.
  color?: string;
  className?: string;
}) {
  const normalizedValue = Math.max(0, Math.min(value, 100));

  return (
    <div
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full bg-surface-active",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          !color && TONES[tone],
        )}
        style={{
          width: `${normalizedValue}%`,
          backgroundColor: color ? displayColor(color) : undefined,
        }}
      />
    </div>
  );
}
