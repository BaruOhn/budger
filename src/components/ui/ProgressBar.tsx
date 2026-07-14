import { cn } from "@/lib/utils";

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
  const tones: Record<ProgressTone, string> = {
    default: "bg-primary",
    success: "bg-success",
    danger: "bg-danger",
  };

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
          tones[tone],
        )}
        style={{
          width: `${normalizedValue}%`,
        }}
      />
    </div>
  );
}