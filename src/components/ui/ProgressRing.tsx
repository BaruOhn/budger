import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/display-color";

/**
 * Kruhový ukazatel plnění (cíle spoření, rozhodnutí 23 – odlišení od
 * vodorovných lišt rozpočtů). Čistě SVG bez Chart.js: obvod kruhu se
 * vykreslí přerušovanou čarou, jejíž první úsek má délku podle hodnoty.
 */
export default function ProgressRing({
  value,
  size = 88,
  strokeWidth = 9,
  color,
  className,
  children,
}: {
  // 0–100; hodnoty mimo rozsah se oříznou.
  value: number;
  size?: number;
  strokeWidth?: number;

  // Barva výplně (např. barva cíle); bez ní zelená spoření.
  color?: string;
  className?: string;

  // Obsah uprostřed kruhu (procenta, ikona).
  children?: ReactNode;
}) {
  const normalizedValue = Math.max(0, Math.min(value, 100));

  const radius = (size - strokeWidth) / 2;

  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {/* Otočení o −90° – plnění začíná nahoře jako ručička hodin. */}
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-surface-active"
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          // Při 0 % bez zaoblení – kulatý konec by nakreslil tečku.
          strokeLinecap={normalizedValue > 0 ? "round" : "butt"}
          strokeDasharray={`${(normalizedValue / 100) * circumference} ${circumference}`}
          className={cn(
            "transition-[stroke-dasharray] duration-500 ease-out",
            !color && "stroke-success",
          )}
          style={color ? { stroke: displayColor(color) } : undefined}
        />
      </svg>

      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
