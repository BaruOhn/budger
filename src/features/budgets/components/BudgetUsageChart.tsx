// src/features/budgets/components/charts/BudgetUsageChart.tsx
"use client";

import { useMemo } from "react";
import { Target } from "lucide-react";
import DoughnutChart from "@/components/charts/DoughnutChart";
import { useChartThemeColors } from "@/lib/charts/useChartThemeColors";
import { formatCurrency } from "@/lib/formatters";

export default function BudgetUsageChart({
  total,
  spent,
}: {
  total: number;
  spent: number;
}) {
  const colors = useChartThemeColors();

  const safeTotal = Math.max(total, 0);
  const safeSpent = Math.max(spent, 0);
  const safeRemaining = Math.max(safeTotal - safeSpent, 0);
  const isOverBudget = safeTotal > 0 && safeSpent > safeTotal;

  const segments = useMemo(
    () => [
      {
        label: "Vyčerpáno",
        value: safeSpent,
        color: isOverBudget ? colors.error : colors.secondary,
      },
      {
        label: "Zbývá",
        value: safeRemaining,
        color: colors.background,
      },
    ],
    [safeSpent, safeRemaining, isOverBudget, colors]
  );

  return (
    <div className="relative h-64 w-64 md:h-72 md:w-72">
      <DoughnutChart
        ariaLabel="Přehled čerpání rozpočtu"
        segments={segments}
        className="h-full w-full"
        cutout="67%"
        borderColor={colors.surface}
        tooltipValueFormatter={formatCurrency}
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <Target
          size={88}
          className="text-foreground/10 md:size-24"
          strokeWidth={1}
        />
      </div>
    </div>
  );
}