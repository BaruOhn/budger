import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ProgressBar from "@/components/ui/ProgressBar";
import { formatCurrency, calculatePercentage } from "@/shared/lib/formatters";
import { BudgetItem } from "../types";

export default function BudgetListItem({ budget }: { budget: BudgetItem }) {
  const progress = calculatePercentage(budget.spentAmount, budget.totalAmount);
  const remaining = Math.max(budget.totalAmount - budget.spentAmount, 0);

  return (
    <Link
      href={`/rozpocty/${budget.id}`}
      className="group block rounded-l-4xl bg-surface px-5 py-6 transition-all hover:bg-surface-hover md:px-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-foreground-muted uppercase tracking-wider">
            {budget.name}
          </p>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <p className="text-3xl font-black tracking-tight text-foreground">
              {formatCurrency(budget.spentAmount)}
            </p>
            <p className="text-sm font-bold text-foreground-muted">
              zbývá z {formatCurrency(budget.totalAmount)}
            </p>
          </div>
        </div>

        <span className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-muted transition-transform group-hover:translate-x-1 group-hover:text-accent">
          <ChevronRight size={24} />
        </span>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs font-black text-foreground-muted">
          <span>STAV ČERPÁNÍ</span>
          <span>{progress} %</span>
        </div>
        <ProgressBar 
          value={progress} 
          tone={progress > 90 ? "danger" : "default"} 
          className="h-3 rounded-none" 
        />
      </div>

      {budget.note && (
        <p className="mt-4 text-sm font-bold text-foreground-muted/80 italic">
          {budget.note}
        </p>
      )}
    </Link>
  );
}