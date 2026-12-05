import Link from "next/link";

import { Check, Edit2, Pin, PinOff, Trash2 } from "lucide-react";

import ItemActions, {
  ITEM_STRETCHED_CLASS,
  type ItemAction,
} from "@/components/ui/ItemActions";
import ProgressRing from "@/components/ui/ProgressRing";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

import { formatMonthLocative } from "../goalForecast";
import type { SavingsGoalListEntry } from "../types";
import { HEADING } from "@/components/ui/headings";

// Krátký stav pod částkou: odhad splnění, nebo kolik zbývá.
function describeStatus({ forecast }: SavingsGoalListEntry): string {
  if (forecast.isReached) {
    return "Cíl je splněný";
  }

  if (forecast.estimatedMonthKey !== null) {
    return `Splníš ${formatMonthLocative(forecast.estimatedMonthKey)}`;
  }

  return `Zbývá ${formatCurrency(forecast.remaining)}`;
}

/**
 * Dlaždice cíle na stránce Spoření (rozhodnutí 23). Kruh místo
 * vodorovné lišty odlišuje cíle (plní se) od rozpočtů (čerpají se).
 * Klik otevře detail cíle; akce podle rozhodnutí 27 (`ItemActions`).
 */
export default function SavingsGoalListItem({
  entry,
  walletId,
  onEdit,
  onDelete,
  onTogglePin,
  isPinPending = false,
}: {
  entry: SavingsGoalListEntry;
  walletId: string;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  isPinPending?: boolean;
}) {
  const { goal, forecast } = entry;

  const progress = calculatePercentage(goal.currentAmount, goal.targetAmount);

  // Pořadí akcí podle rozhodnutí 27.
  const actions: ItemAction[] = [
    {
      label: goal.pinned ? "Odepnout z Přehledu" : "Připnout na Přehled",
      ariaLabel: goal.pinned
        ? `Odepnout cíl ${goal.name} z Přehledu`
        : `Připnout cíl ${goal.name} na Přehled`,
      icon: goal.pinned ? PinOff : Pin,
      onSelect: onTogglePin,
      pressed: goal.pinned,
      disabled: isPinPending,
    },
    {
      label: "Upravit",
      ariaLabel: `Upravit cíl ${goal.name}`,
      icon: Edit2,
      onSelect: onEdit,
    },
    {
      label: "Smazat",
      ariaLabel: `Smazat cíl ${goal.name}`,
      icon: Trash2,
      onSelect: onDelete,
      tone: "danger",
    },
  ];

  return (
    <Card
      as="article"
      interactive
      padding="none"
      className="group relative overflow-hidden"
    >
      <div className="flex h-full flex-col gap-4 p-5 md:p-6">
        <div className="flex items-start justify-between gap-4">
          {/* Kruh v barvě cíle (S1b). */}
          <ProgressRing value={progress} color={goal.color}>
            {/* Procenta přečte čtečka z textu dlaždice, kruh je skrytý. */}
            {forecast.isReached ? (
              <Check
                size={30}
                strokeWidth={3}
                color={goal.color}
                aria-hidden="true"
              />
            ) : (
              <span className="text-lg font-black text-foreground">
                {progress} %
              </span>
            )}
          </ProgressRing>

          <ItemActions actions={actions} itemName={`cíl ${goal.name}`} />
        </div>

        <div className="min-w-0">
          {/* Ikona cíle u názvu (S1b). */}
          <h2 className={cn(HEADING.card, "flex min-w-0 items-center gap-2")}>
            <CategoryIcon icon={goal.icon} color={goal.color} size={24} />

            {/* Odkaz na detail roztažený přes celou dlaždici (rozhodnutí 27). */}
            <Link
              href={`/${walletId}/sporeni/${goal.id}`}
              className={cn(ITEM_STRETCHED_CLASS, "truncate")}
            >
              {goal.name}
            </Link>
          </h2>

          {/* Připnutí je vidět stále jako odznak. */}
          {goal.pinned && (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-bold text-primary">
              <Pin size={12} aria-hidden="true" />
              Na Přehledu
            </p>
          )}

          <p className="mt-2 text-sm font-bold text-foreground-muted">
            <span className="text-xl font-black text-foreground">
              {formatCurrency(goal.currentAmount)}
            </span>{" "}
            z {formatCurrency(goal.targetAmount)}
          </p>

          <p className="mt-1 text-sm font-bold text-foreground-muted">
            <span className="sr-only">Naspořeno {progress} %. </span>
            {describeStatus(entry)}
          </p>
        </div>
      </div>
    </Card>
  );
}
