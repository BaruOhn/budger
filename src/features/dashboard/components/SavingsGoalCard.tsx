import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { DashboardSavingsGoal } from "../types";
import DashboardEmptyCard from "./DashboardEmptyCard";
import DashboardLinkedCard from "./DashboardLinkedCard";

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
      <DashboardEmptyCard
        title="Cíl spoření"
        description="Zatím nemáš žádný cíl spoření."
        href={`/${walletId}/sporeni`}
        linkLabel="Založit cíl"
      />
    );
  }

  const progress = calculatePercentage(goal.savedAmount, goal.targetAmount);

  return (
    <DashboardLinkedCard
      label="Cíl spoření"
      name={goal.name}
      nameIcon={<CategoryIcon icon={goal.icon} color={goal.color} size={24} />}
      href={`/${walletId}/sporeni/${goal.id}`}
      linkLabel={`Detail cíle ${goal.name}`}
    >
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
    </DashboardLinkedCard>
  );
}
