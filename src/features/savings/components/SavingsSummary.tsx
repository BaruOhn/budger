"use client";

import {
  ChevronLeft,
  ChevronRight,
  WalletMinimal,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/formatters";

import { SavingsGoal } from "../types";
import SavingsGoalProgressChart from "./SavingsGoalProgressChart";

export default function SavingsSummary({
  goal,
  onNext,
  onPrev,
  hasNext,
  hasPrev,
}: {
  goal: SavingsGoal;
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
}) {
  return (
    <div className="flex w-full flex-col items-center rounded-3xl border border-border bg-surface py-6">
      <div className="mb-6 inline-flex items-center gap-2 rounded-3xl bg-accent-subtle px-4 py-2">
        <WalletMinimal
          size={18}
          className="text-accent"
        />

        <span className="text-base font-black text-foreground">
          {goal.name}
        </span>
      </div>

      <SavingsGoalProgressChart goal={goal} />

      <div className="mt-8 flex w-full items-center justify-center gap-6 px-4">
        <Button
          variant="icon"
          aria-label="Předchozí cíl"
          onClick={onPrev}
          disabled={!hasPrev}
        >
          <ChevronLeft size={24} />
        </Button>

        <div className="min-w-50 text-center">
          <p className="text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {formatCurrency(goal.currentAmount)}
          </p>

          <p className="mt-1 text-sm font-bold uppercase tracking-widest text-foreground-muted">
            z cílových{" "}
            {formatCurrency(goal.targetAmount)}
          </p>
        </div>

        <Button
          variant="icon"
          aria-label="Další cíl"
          onClick={onNext}
          disabled={!hasNext}
        >
          <ChevronRight size={24} />
        </Button>
      </div>
    </div>
  );
}