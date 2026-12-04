import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import {
  calculatePercentage,
  formatCurrency,
  formatExactCurrency,
} from "@/lib/formatters";

import type { DashboardSavingsGoal } from "../types";

const linkClassName =
  "inline-flex items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover";

/**
 * Stav naposledy upraveného cíle spoření.
 * Cíl není vázaný na měsíc, výběr měsíce ho neovlivňuje.
 */
export function SavingsGoalCard({
  goal,
  walletId,
}: {
  goal: DashboardSavingsGoal | null;
  walletId: string;
}) {
  if (!goal) {
    return (
      <Card>
        <h2 className="text-lg font-black tracking-tight text-foreground">
          Cíl spoření
        </h2>

        <p className="mt-2 text-sm font-medium text-foreground-muted">
          Zatím nemáš žádný cíl spoření.
        </p>

        <Link href={`/${walletId}/sporeni`} className={`mt-4 ${linkClassName}`}>
          Založit cíl
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </Card>
    );
  }

  const progress = calculatePercentage(goal.savedAmount, goal.targetAmount);

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            Cíl spoření
          </p>

          {/* Ikona cíle u názvu (S1b). */}
          <h2 className="mt-1 flex min-w-0 items-center gap-2 text-lg font-black tracking-tight text-foreground">
            <CategoryIcon icon={goal.icon} color={goal.color} size={24} />

            <span className="truncate">{goal.name}</span>
          </h2>
        </div>

        <Link
          href={`/${walletId}/sporeni/${goal.id}`}
          className={`shrink-0 ${linkClassName}`}
        >
          Detail
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <p className="text-3xl font-black tracking-tight text-foreground">
          {formatCurrency(goal.savedAmount)}
        </p>

        <p className="text-sm font-bold text-foreground-muted">
          {/* Zadaný cíl s haléři, když nějaké má (rozhodnutí 22). */}z{" "}
          {formatExactCurrency(goal.targetAmount)}
        </p>
      </div>

      {/* Lišta v barvě cíle (S1b). */}
      <ProgressBar value={progress} color={goal.color} className="mt-4" />

      <p className="mt-2 text-xs font-bold text-foreground-muted">
        {progress >= 100 ? "Cíl je splněný" : `Naspořeno ${progress} %`}
      </p>
    </Card>
  );
}
