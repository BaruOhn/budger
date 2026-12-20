import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";

import type { DashboardSavingsGoal } from "../types";
import {
  DASHBOARD_CARD_LINK_CLASS,
  DashboardCardDetailLink,
  DASHBOARD_LINKED_CARD_CLASS,
} from "./card-link";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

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
        <h2 className={TEXT.heading}>Cíl spoření</h2>

        <p className={cn(TEXT.text, "text-foreground-muted mt-2")}>
          Zatím nemáš žádný cíl spoření.
        </p>

        <Link
          href={`/${walletId}/sporeni`}
          className={`mt-4 ${DASHBOARD_CARD_LINK_CLASS}`}
        >
          Založit cíl
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </Card>
    );
  }

  const progress = calculatePercentage(goal.savedAmount, goal.targetAmount);

  return (
    <Card interactive className={DASHBOARD_LINKED_CARD_CLASS}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={TEXT.label}>Cíl spoření</p>

          {/* Ikona cíle u názvu (S1b). */}
          <h2
            className={cn(TEXT.heading, "mt-1 flex min-w-0 items-center gap-2")}
          >
            <CategoryIcon icon={goal.icon} color={goal.color} size={24} />

            <span className="break-words">{goal.name}</span>
          </h2>
        </div>

        <DashboardCardDetailLink
          href={`/${walletId}/sporeni/${goal.id}`}
          label={`Detail cíle ${goal.name}`}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <p className={TEXT.title}>{formatCurrency(goal.savedAmount)}</p>

        <p className={cn(TEXT.text, "text-foreground-muted")}>
          z {formatCurrency(goal.targetAmount)}
        </p>
      </div>

      {/* Lišta v barvě cíle (S1b). */}
      <ProgressBar value={progress} color={goal.color} className="mt-4" />

      <p className={cn(TEXT.caption, "mt-2")}>
        {progress >= 100 ? "Cíl je splněný" : `Naspořeno ${progress} %`}
      </p>
    </Card>
  );
}
