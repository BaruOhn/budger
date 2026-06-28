// src/features/savings/components/SavingsGoalProgressChart.tsx
"use client";

import { PiggyBank } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import DoughnutChart from "@/components/charts/DoughnutChart";
import { formatCurrency } from "@/lib/formatters";
import { SavingsGoal } from "../types";

interface ChartColors {
  accent: string;
  secondary: string;
  surface: string;
}

const FALLBACK_COLORS: ChartColors = {
  accent: "#22c55e",
  secondary: "#e5e7eb",
  surface: "#ffffff",
};

function readCssVariable(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;

  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();

  return value || fallback;
}

export default function SavingsGoalProgressChart({
  goal,
}: {
  goal: SavingsGoal;
}) {
  const [colors, setColors] = useState<ChartColors>(FALLBACK_COLORS);

  useEffect(() => {
    const updateColors = () => {
      setColors({
        accent: readCssVariable("--color-accent", FALLBACK_COLORS.accent),
        secondary: readCssVariable(
          "--color-secondary",
          FALLBACK_COLORS.secondary
        ),
        surface: readCssVariable("--color-surface", FALLBACK_COLORS.surface),
      });
    };

    updateColors();

    const observer = new MutationObserver(updateColors);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    return () => observer.disconnect();
  }, []);

  const currentAmount = Math.max(goal.currentAmount, 0);
  const remainingAmount = Math.max(goal.targetAmount - goal.currentAmount, 0);

  const segments = useMemo(
    () => [
      {
        label: "Naspořeno",
        value: currentAmount,
        color: colors.accent,
      },
      {
        label: "Zbývá",
        value: remainingAmount,
        color: colors.secondary,
      },
    ],
    [currentAmount, remainingAmount, colors]
  );

  return (
    <div className="relative h-72 w-72 md:h-80 md:w-80">
      <DoughnutChart
        ariaLabel={`Průběh spoření pro cíl ${goal.name}`}
        segments={segments}
        className="h-full w-full"
        borderColor={colors.surface}
        tooltipValueFormatter={formatCurrency}
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <PiggyBank
          size={100}
          className="text-foreground/10 md:size-24"
          strokeWidth={1}
        />
      </div>
    </div>
  );
}