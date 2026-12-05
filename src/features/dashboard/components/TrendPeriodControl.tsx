"use client";

import SegmentedControl from "@/components/ui/SegmentedControl";

import { TREND_MONTH_OPTIONS, type TrendMonthCount } from "../trend";

const OPTIONS = TREND_MONTH_OPTIONS.map((count) => ({
  value: String(count),
  label: `${count} měsíců`,
}));

/**
 * Období grafu vývoje – 6 / 12 měsíců (MOD1e). Sdílí ho graf příjmů
 * a výdajů na Přehledu, vývoj kategorií v Transakcích i vývoj cíle
 * spoření; dřív měl každý graf vlastní kopii přepínače.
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
      // Hodnoty voleb jsou řetězce, zpět na číslo ze seznamu možností.
      onChange={(next) => onChange(Number(next) as TrendMonthCount)}
      className={className}
    />
  );
}
