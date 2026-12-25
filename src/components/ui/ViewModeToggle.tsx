"use client";

import { Grid2X2, List } from "lucide-react";

import type { ViewMode } from "@/lib/view-mode";

import SegmentedControl, { type SegmentedOption } from "./SegmentedControl";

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

/** Vykreslí přepínač Seznam / Mřížka u kategorií a štítků. */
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
