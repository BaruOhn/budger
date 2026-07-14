"use client";

import {
  Target,
} from "lucide-react";

import DoughnutChart, {
  type DoughnutChartSegment,
} from "@/components/charts/DoughnutChart";

import {
  formatCurrency,
} from "@/lib/formatters";

import { cn } from "@/lib/utils";

export default function BudgetUsageChart({
  total,
  spent,
}: {
  total: number;
  spent: number;
}) {
  const safeTotal =
    Math.max(total, 0);

  const safeSpent =
    Math.max(spent, 0);

  const safeRemaining =
    Math.max(
      safeTotal - safeSpent,
      0,
    );

  const isOverBudget =
    safeTotal > 0 &&
    safeSpent > safeTotal;

  const segments:
    DoughnutChartSegment[] = [
    {
      label: "Vyčerpáno",
      value: safeSpent,

      themeColor:
        isOverBudget
          ? "danger"
          : "primary",
    },
    {
      label: "Zbývá",
      value: safeRemaining,
      themeColor:
        "surfaceActive",
    },
  ];

  return (
    <div className="relative h-64 w-64 md:h-72 md:w-72">
      <DoughnutChart
        ariaLabel="Přehled čerpání rozpočtu"
        segments={segments}
        className="h-full w-full"
        cutout="52%"
        tooltipValueFormatter={
          formatCurrency
        }
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <Target
          size={88}
          strokeWidth={1}
          aria-hidden
          className={cn(
            "md:size-24",

            isOverBudget
              ? "text-danger/20"
              : "text-primary/20",
          )}
        />
      </div>
    </div>
  );
}