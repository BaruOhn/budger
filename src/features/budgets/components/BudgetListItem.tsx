// Část upraveného features/budgets/components/BudgetListItem.tsx
import Link from "next/link";
import { ChevronRight, Edit2, Trash2 } from "lucide-react";
import ProgressBar from "@/components/ui/ProgressBar";
import { formatCurrency, calculatePercentage } from "@/lib/formatters";
import { BudgetItem } from "../types";

export default function BudgetListItem({
  budget,
  walletId,
  onEdit,
  onDelete
}: {
  budget: BudgetItem;
  walletId: string;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const progress = calculatePercentage(budget.spentAmount, budget.totalAmount);

  return (
    <div className="relative group block rounded-l-4xl bg-surface transition-all hover:bg-surface-hover">
      <div className="absolute right-4 top-4 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 z-10">
        <button
          onClick={(e) => { e.preventDefault(); onEdit?.(); }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground-muted hover:text-accent backdrop-blur-sm"
        >
          <Edit2 size={16} />
        </button>
        <button
          onClick={(e) => { e.preventDefault(); onDelete?.(); }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground-muted hover:text-error backdrop-blur-sm"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <Link
        href={`/${walletId}/rozpocty/${budget.id}`}
        className="block px-5 py-6 md:px-8 h-full"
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
    </div>
  );
}