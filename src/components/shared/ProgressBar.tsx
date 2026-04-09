import React from "react";
import { cn } from "@/lib/utils";

type ProgressTone = "default" | "success" | "danger";

function getToneClassName(tone: ProgressTone) {
  switch (tone) {
    case "success":
      return "bg-success";
    case "danger":
      return "bg-error";
    default:
      return "bg-accent";
  }
}

export default function ProgressBar({
  value,
  tone = "default",
  className,
}: {
  value: number;
  tone?: ProgressTone;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "h-3 w-full overflow-hidden rounded-full bg-secondary/80",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500",
          getToneClassName(tone)
        )}
        style={{ width: `${Math.max(0, Math.min(value, 100))}%` }}
      />
    </div>
  );
}