import React, { useMemo } from "react";
import { cn } from "@/shared/lib/utils";

interface LegendItem {
  id: string;
  label: string;
  valueLabel?: string;
  colorClassName: string;
}

interface Segment {
  value: number;
  color: string; // Hex nebo CSS proměnná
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
  innerSizeClassName = "h-28 w-28", // Zvětšeno pro lepší čitelnost vnitřku
  className,
}: SummaryDonutChartProps) {
  
  // Memoizace gradientu, aby se nepřepočítával při každém re-renderu
  const gradient = useMemo(() => {
    const normalized = normalizeSegments(segments);
    return buildConicGradient(normalized);
  }, [segments]);

  return (
    <div className={cn("flex flex-col items-center w-full", className)}>
      {/* Samotný graf */}
      <div
        className={cn(
          "relative rounded-full border-4 border-border/50 shadow-inner",
          sizeClassName
        )}
        style={{ background: gradient }}
        aria-label={ariaLabel}
        role="img"
      >
        {/* Vnitřní "díra" donut grafu */}
        <div
          className={cn(
            "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface shadow-sm",
            innerSizeClassName
          )}
        />
      </div>

      {/* Legenda */}
      {legend.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {legend.map((item) => (
            <div key={item.id} className="flex items-center gap-2.5">
              <span className={cn("h-3 w-3 rounded-full ring-2 ring-background", item.colorClassName)} />
              <span className="text-sm font-bold text-foreground-muted">
                {item.label}
                {item.valueLabel && (
                  <span className="ml-1 text-foreground">({item.valueLabel})</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** * POMOCNÉ FUNKCE (Ponechány v souboru nebo přesunuty do lib/charts.ts)
 */

function normalizeSegments(segments: Segment[]): Segment[] {
  const safeSegments = segments.map((s) => ({ ...s, value: Math.max(0, s.value) }));
  const total = safeSegments.reduce((sum, s) => sum + s.value, 0);

  if (total <= 0) {
    return [{ value: 100, color: "var(--color-secondary)" }];
  }

  return safeSegments.map((s) => ({
    ...s,
    value: (s.value / total) * 100,
  }));
}

function buildConicGradient(segments: Segment[]): string {
  let currentStart = 0;
  const stops = segments.map((s) => {
    const start = currentStart;
    const end = currentStart + s.value;
    currentStart = end;
    return `${s.color} ${start}% ${end}%`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}