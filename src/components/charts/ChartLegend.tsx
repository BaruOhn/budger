import type { ReactNode } from "react";

import { TEXT } from "@/components/ui/typography";
import { displayColor } from "@/lib/display-color";
import { cn } from "@/lib/utils";

// Značka napodobuje, jak je řada nakreslená v grafu.
const MARKER_CLASSES = {
  dot: "size-3 rounded-full",
  line: "h-0.5 w-4",
  dashed: "w-4 border-t-2 border-dashed",
} as const;

/**
 * Vykreslí legendu nad sloupcovým nebo čárovým grafem, položky jsou
 * `LegendItem`. Koláč Transakcí má vlastní, její položky filtrují seznam.
 */
export default function ChartLegend({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <ul
      className={cn(TEXT.caption, "flex flex-wrap gap-x-4 gap-y-1", className)}
    >
      {children}
    </ul>
  );
}

/**
 * Vykreslí položku legendy, tedy značku v barvě řady a její název.
 *
 * @param color Barva tečky z databáze, pevnou barvu zadá `markerClassName`.
 */
export function LegendItem({
  marker = "dot",
  markerClassName,
  color,
  children,
}: {
  marker?: keyof typeof MARKER_CLASSES;
  markerClassName?: string;
  color?: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={cn(MARKER_CLASSES[marker], markerClassName)}
        style={color ? { backgroundColor: displayColor(color) } : undefined}
      />
      {children}
    </li>
  );
}
