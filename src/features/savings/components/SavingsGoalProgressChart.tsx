"use client";

import {
  PiggyBank,
} from "lucide-react";

import DoughnutChart, {
  type DoughnutChartSegment,
} from "@/components/charts/DoughnutChart";

import {
  formatCurrency,
} from "@/lib/formatters";

import type {
  SavingsGoal,
} from "../types";

export default function SavingsGoalProgressChart({
  goal,
}: {
  goal: SavingsGoal;
}) {
  const currentAmount =
    Math.max(
      goal.currentAmount,
      0,
    );

  const remainingAmount =
    Math.max(
      goal.targetAmount -
        goal.currentAmount,
      0,
    );

  const segments:
    DoughnutChartSegment[] = [
    {
      label: "Naspořeno",
      value: currentAmount,
      themeColor: "success",
    },
    {
      label: "Zbývá",
      value: remainingAmount,
      themeColor:
        "surfaceActive",
    },
  ];

  return (
    <div className="relative h-72 w-72 md:h-80 md:w-80">
      <DoughnutChart
        ariaLabel={`Průběh spoření pro cíl ${goal.name}`}
        segments={segments}
        className="h-full w-full"
        cutout="52%"
        tooltipValueFormatter={
          formatCurrency
        }
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <PiggyBank
          size={100}
          strokeWidth={1}
          aria-hidden
          className="text-success/25 md:size-24"
        />
      </div>
    </div>
  );
}