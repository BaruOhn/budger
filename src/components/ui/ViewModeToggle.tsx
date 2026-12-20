"use client";

import { Grid2X2, List } from "lucide-react";

import SegmentedControl, { type SegmentedOption } from "./SegmentedControl";
import type { ViewMode } from "@/lib/view-mode";

// Jen ikony – jméno volby dostane čtečka i bublina přes `ariaLabel`.
const VIEW_OPTIONS: readonly SegmentedOption<ViewMode>[] = [
  {
    value: "list",
    label: <List size={18} aria-hidden="true" />,
    ariaLabel: "Zobrazit jako seznam",
  },
  {
    value: "grid",
    label: <Grid2X2 size={18} aria-hidden="true" />,
    ariaLabel: "Zobrazit jako mřížku",
  },
];

/**
 * Seznam / mřížka u kategorií a štítků – společný `SegmentedControl`
 * (MOD1e), dřív vlastní přepínač s hranatými tlačítky.
 */
export default function ViewModeToggle({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}) {
  return (
    <SegmentedControl
      ariaLabel="Způsob zobrazení"
      options={VIEW_OPTIONS}
      value={value}
      onChange={onChange}
    />
  );
}
