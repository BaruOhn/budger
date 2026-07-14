import React, { useMemo } from "react";
import { cn } from "@/lib/utils";

interface LegendItem {
  id: string;
  label: string;
  valueLabel?: string;
  colorClassName: string;
}

interface Segment {
  value: number;
  color: string;
}

interface SummaryDonutChartProps {
  ariaLabel: string;
  segments: Segment[];
  legend?: LegendItem[];
  sizeClassName?: string;
  innerSizeClassName?: string;
  className?: string;
}

export default function SummaryDonutChart({
  ariaLabel,
  segments,
  legend = [],
  sizeClassName = "h-56 w-56",
  innerSizeClassName = "h-28 w-28",
  className,
}: SummaryDonutChartProps) {
  const gradient = useMemo(() => {
    const normalized = normalizeSegments(segments);

    return buildConicGradient(normalized);
  }, [segments]);

  return (
    <div
      className={cn(
        "flex w-full flex-col items-center",
        className,
      )}
    >
      <div
        className={cn(
          "relative rounded-full shadow-inner",
          sizeClassName,
        )}
        style={{
          background: gradient,
        }}
        aria-label={ariaLabel}
        role="img"
      >
        <div
          className={cn(
            "absolute left-1/2 top-1/2",
            "-translate-x-1/2 -translate-y-1/2",
            "rounded-full bg-surface",
            innerSizeClassName,
          )}
        />
      </div>

      {legend.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {legend.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2.5"
            >
              <span
                className={cn(
                  "h-3 w-3 rounded-full",
                  "ring-2 ring-surface",
                  item.colorClassName,
                )}
              />

              <span className="text-sm font-bold text-foreground-muted">
                {item.label}

                {item.valueLabel && (
                  <span className="ml-1 text-foreground">
                    ({item.valueLabel})
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function normalizeSegments(
  segments: Segment[],
): Segment[] {
  const safeSegments = segments.map((segment) => ({
    ...segment,
    value: Math.max(0, segment.value),
  }));

  const total = safeSegments.reduce(
    (sum, segment) => sum + segment.value,
    0,
  );

  if (total <= 0) {
    return [
      {
        value: 100,
        color: "var(--surface-active)",
      },
    ];
  }

  return safeSegments.map((segment) => ({
    ...segment,
    value: (segment.value / total) * 100,
  }));
}

function buildConicGradient(
  segments: Segment[],
): string {
  let currentStart = 0;

  const stops = segments.map((segment) => {
    const start = currentStart;
    const end = currentStart + segment.value;

    currentStart = end;

    return `${segment.color} ${start}% ${end}%`;
  });

  return `conic-gradient(${stops.join(", ")})`;
}