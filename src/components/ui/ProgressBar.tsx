import { cn } from "@/shared/lib/utils";

type ProgressTone = "default" | "success" | "danger";

export default function ProgressBar({
  value,
  tone = "default",
  className,
}: {
  value: number;
  tone?: ProgressTone;
  className?: string;
}) {
  const tones = {
    default: "bg-accent",
    success: "bg-success",
    danger: "bg-error",
  };

  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-secondary/50", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500 ease-out", tones[tone])}
        style={{ width: `${Math.max(0, Math.min(value, 100))}%` }}
      />
    </div>
  );
}