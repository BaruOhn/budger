import React from "react";

interface SummaryDonutChartLegendItem {
  id: string;
  label: string;
  valueLabel?: string;
  colorClassName: string;
  ringClassName?: string;
}

export default function SummaryDonutChart({
  ariaLabel,
  segments,
  legend = [],
  sizeClassName = "h-56 w-56",
  innerSizeClassName = "h-25.5 w-25.5",
}: {
  ariaLabel: string;
  segments: Array<{
    value: number;
    color: string;
  }>;
  legend?: SummaryDonutChartLegendItem[];
  sizeClassName?: string;
  innerSizeClassName?: string;
}) {
  const normalizedSegments = normalizeSegments(segments);
  const gradient = buildConicGradient(normalizedSegments);

  return (
    <div className="mx-auto flex w-full max-w-70 flex-col items-center">
      <div
        className={`relative rounded-full border-4 border-foreground/80 ${sizeClassName}`}
        style={{ background: gradient }}
        aria-label={ariaLabel}
        role="img"
      >
        <div
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface ${innerSizeClassName}`}
        />
      </div>

      {legend.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {legend.map((item) => (
            <div key={item.id} className="flex items-center gap-2">
              <span
                className={`h-3 w-3 rounded-full ${item.colorClassName} ${item.ringClassName ?? ""}`}
              />
              <span className="text-sm font-bold text-foreground/70">
                {item.label}
                {item.valueLabel ? ` ${item.valueLabel}` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function normalizeSegments(
  segments: Array<{
    value: number;
    color: string;
  }>
) {
  const safeSegments = segments.map((segment) => ({
    ...segment,
    value: Math.max(0, segment.value),
  }));

  const total = safeSegments.reduce((sum, segment) => sum + segment.value, 0);

  if (total <= 0) {
    return [{ value: 100, color: "var(--color-secondary)" }];
  }

  return safeSegments.map((segment) => ({
    ...segment,
    value: (segment.value / total) * 100,
  }));
}

function buildConicGradient(
  segments: Array<{
    value: number;
    color: string;
  }>
) {
  let currentStart = 0;

  const stops = segments.map((segment) => {
    const start = currentStart;
    const end = currentStart + segment.value;
    currentStart = end;

    return `${segment.color} ${start}% ${end}%`;
  });

  return `conic-gradient(${stops.join(", ")})`;
}