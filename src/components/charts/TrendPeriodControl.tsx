"use client";

import SegmentedControl from "@/components/ui/SegmentedControl";
import {
  TREND_MONTH_OPTIONS,
  type TrendMonthCount,
} from "@/lib/charts/trend-period";

const OPTIONS = TREND_MONTH_OPTIONS.map((count) => ({
  value: String(count),
  label: `${count} měsíců`,
}));

/**
 * Vykreslí přepínač období grafu po měsících. Sdílejí ho všechny grafy
 * vývoje, aby vypadal a choval se všude stejně.
 */
export default function TrendPeriodControl({
  value,
  onChange,
  ariaLabel,
  className,
}: {
  value: TrendMonthCount;
  onChange: (value: TrendMonthCount) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <SegmentedControl
      ariaLabel={ariaLabel}
      options={OPTIONS}
      value={String(value)}
      // `SegmentedControl` pracuje s řetězci, hodnotu proto převedeme zpět na číslo.
      onChange={(next) => onChange(Number(next) as TrendMonthCount)}
      className={className}
    />
  );
}
