import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ProgressBar from "@/components/shared/ProgressBar";
import { formatCurrency } from "@/lib/currency";
import { calculatePercentage } from "@/lib/percentage";
import { BudgetItem } from "@/types/budgets";

export default function BudgetListItem({
  budget,
}: {
  budget: BudgetItem;
}) {
  const progress = calculatePercentage(budget.spentAmount, budget.totalAmount);
  const remaining = Math.max(budget.totalAmount - budget.spentAmount, 0);

  return (
    <Link
      href={`/rozpocty/${budget.id}`}
      className="block rounded-l-4xl bg-surface px-5 py-5 transition-colors hover:bg-primary md:px-6 md:py-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-foreground/75">{budget.name}</p>

          <div className="mt-2 flex flex-wrap items-end gap-x-2 gap-y-1">
            <p className="text-3xl font-black tracking-tight text-foreground">
              {formatCurrency(budget.spentAmount)}
            </p>
            <p className="pb-1 text-sm font-bold text-foreground/60">
              zbývá z {formatCurrency(budget.totalAmount)}
            </p>
          </div>
        </div>

        <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/65">
          <ChevronRight size={24} />
        </span>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-3 text-sm font-bold text-foreground/60">
          <span>{progress} %</span>
        </div>

        <ProgressBar value={progress} className="h-4 rounded-none" />
      </div>

      <p className="mt-4 text-sm font-bold text-foreground/75 md:text-base">
        {budget.note}
      </p>
    </Link>
  );
}