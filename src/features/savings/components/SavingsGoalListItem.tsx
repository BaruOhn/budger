import Link from "next/link";
import { Check, Pin, Repeat } from "lucide-react";

import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import ProgressRing from "@/components/ui/ProgressRing";
import { TEXT } from "@/components/ui/typography";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { recurringDepositLabel } from "../savings-display";
import type { SavingsGoalListEntry } from "../types";

/**
 * Vykreslí dlaždici cíle na stránce Spoření. Kruh místo vodorovné lišty
 * odlišuje cíle, které se plní, od rozpočtů, které se čerpají. Klik
 * kamkoli otevře detail cíle.
 */
export default function SavingsGoalListItem({
  entry,
  isPinned,
  walletId,
}: {
  entry: SavingsGoalListEntry;
  isPinned: boolean;
  walletId: string;
}) {
  const { goal, forecast } = entry;
  const progress = calculatePercentage(goal.currentAmount, goal.targetAmount);
  const depositLabel = recurringDepositLabel(goal.recurringDeposits);
  const hasBadges = isPinned || forecast.isReached || depositLabel !== null;

  return (
    <Card
      as="article"
      interactive
      padding="none"
      className="group relative overflow-hidden"
    >
      <div className="flex h-full flex-col gap-5 p-5 md:p-6">
        {/* Kruh dáme vpravo vedle názvu, pod ním by byl text namačkaný. */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className={cn(TEXT.heading, "flex min-w-0 items-center gap-2")}>
              <CategoryIcon icon={goal.icon} color={goal.color} size={24} />

              <Link
                href={`/${walletId}/sporeni/${goal.id}`}
                className={cn(ITEM_STRETCHED_CLASS, "wrap-break-word")}
              >
                {goal.name}
              </Link>
            </h2>

            <p className={cn(TEXT.title, "mt-3 text-foreground")}>
              {formatCurrency(goal.currentAmount)}
            </p>

            <p className={cn(TEXT.text, "text-foreground-muted")}>
              z {formatCurrency(goal.targetAmount)}
            </p>
          </div>

          {/* Kruh čtečkám skryjeme, procenta přečtou z textu pod ním. */}
          <ProgressRing value={progress} size={80} color={goal.color}>
            {forecast.isReached ? (
              <Check
                size={28}
                strokeWidth={3}
                color={goal.color}
                aria-hidden="true"
              />
            ) : (
              <span className={cn(TEXT.item, "text-foreground")}>
                {progress} %
              </span>
            )}
          </ProgressRing>
        </div>

        <p className="sr-only">Naspořeno {progress} %.</p>

        {/* Odznaky držíme v patičce, aby byly dole i u dlaždic s kratším obsahem. */}
        {hasBadges && (
          <div className="mt-auto flex flex-wrap gap-1.5">
            {forecast.isReached && (
              <Badge tone="success" icon={Check}>
                Splněno
              </Badge>
            )}

            {depositLabel && (
              <Badge icon={Repeat} insideHoverCard>
                <span className="sr-only">Pravidelný vklad: </span>
                {depositLabel}
              </Badge>
            )}

            {isPinned && (
              <Badge tone="primary" icon={Pin} insideHoverCard>
                Na Přehledu
              </Badge>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
