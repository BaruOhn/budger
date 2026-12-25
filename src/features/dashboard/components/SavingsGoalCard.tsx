import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { DashboardSavingsGoal } from "../types";
import {
  DASHBOARD_CARD_LINK_CLASS,
  DASHBOARD_LINKED_CARD_CLASS,
  DashboardCardDetailLink,
} from "./card-link";

/**
 * Vykreslí kartu Cíl spoření s lištou v barvě cíle. Bez cíle nabídne
 * jeho založení.
 *
 * Cíl není vázaný na měsíc, výběr měsíce kartu nemění.
 */
export default function SavingsGoalCard({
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

        <p className={cn(TEXT.text, "mt-2 text-foreground-muted")}>
          Zatím nemáš žádný cíl spoření.
        </p>

        <Link
          href={`/${walletId}/sporeni`}
          className={cn("mt-4", DASHBOARD_CARD_LINK_CLASS)}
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

          <h2
            className={cn(TEXT.heading, "mt-1 flex min-w-0 items-center gap-2")}
          >
            <CategoryIcon icon={goal.icon} color={goal.color} size={24} />

            <span className="wrap-break-word">{goal.name}</span>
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

      <ProgressBar value={progress} color={goal.color} className="mt-4" />

      {/* O splnění rozhodují částky, 99,6 % se zaokrouhlí na 100 %. */}
      <p className={cn(TEXT.caption, "mt-2")}>
        {goal.savedAmount >= goal.targetAmount
          ? "Cíl je splněný"
          : `Naspořeno ${progress} %`}
      </p>
    </Card>
  );
}
