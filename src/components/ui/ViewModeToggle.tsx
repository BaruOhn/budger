"use client";

import {
  Grid2X2,
  List,
  type LucideIcon,
} from "lucide-react";

export type ViewMode = "list" | "grid";

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}

const VIEW_OPTIONS: {
  value: ViewMode;
  label: string;
  icon: LucideIcon;
}[] = [
  {
    value: "list",
    label: "Zobrazit jako seznam",
    icon: List,
  },
  {
    value: "grid",
    label: "Zobrazit jako mřížku",
    icon: Grid2X2,
  },
];

export default function ViewModeToggle({
  value,
  onChange,
}: ViewModeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Způsob zobrazení"
      className="
        inline-flex
        items-center
        rounded-2xl
        bg-surface-subtle
        p-1
      "
    >
      {VIEW_OPTIONS.map((option) => {
        const Icon = option.icon;
        const isActive =
          value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            title={option.label}
            aria-label={option.label}
            aria-pressed={isActive}
            onClick={() =>
              onChange(option.value)
            }
            className={`
              flex size-9
              items-center justify-center
              rounded-xl
              transition-colors
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-primary/40
              ${
                isActive
                  ? "bg-surface text-primary shadow-sm"
                  : `
                    text-foreground-muted
                    hover:bg-surface-hover
                    hover:text-foreground
                  `
              }
            `}
          >
            <Icon size={18} />
          </button>
        );
      })}
    </div>
  );
}