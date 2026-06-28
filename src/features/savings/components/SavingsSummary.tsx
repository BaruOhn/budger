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
    <div className="flex w-full flex-col items-center rounded-[40px] border border-border/40 bg-surface py-6 shadow-sm">
      <div className="mb-6 inline-flex items-center gap-2 rounded-xl border border-border/50 bg-background px-4 py-2 shadow-sm">
        <WalletMinimal size={18} className="text-accent" />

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
          className={!hasPrev ? "cursor-not-allowed opacity-30" : ""}
        >
          <ChevronLeft size={24} />
        </Button>

        <div className="min-w-50 text-center">
          <p className="text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {formatCurrency(goal.currentAmount)}
          </p>

          <p className="mt-1 text-sm font-bold uppercase tracking-widest text-foreground-muted">
            z cílových {formatCurrency(goal.targetAmount)}
          </p>
        </div>

        <Button
          variant="icon"
          aria-label="Další cíl"
          onClick={onNext}
          disabled={!hasNext}
          className={!hasNext ? "cursor-not-allowed opacity-30" : ""}
        >
          <ChevronRight size={24} />
        </Button>
      </div>
    </div>
  );
}