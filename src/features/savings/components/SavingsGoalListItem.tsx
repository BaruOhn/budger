import Link from "next/link";

import { Check, Edit2, Pin, Trash2 } from "lucide-react";

import PinButton from "@/components/ui/PinButton";
import ProgressRing from "@/components/ui/ProgressRing";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import {
  calculatePercentage,
  formatCurrency,
  formatExactCurrency,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { formatMonthLocative } from "../goalForecast";
import type { SavingsGoalListEntry } from "../types";

const actionButtonClassName = cn(
  "flex size-9 items-center justify-center",
  "rounded-full",
  "bg-surface-subtle text-foreground-muted",
  "transition-colors",
);

// Krátký stav pod částkou: odhad splnění, nebo kolik zbývá.
function describeStatus({ forecast }: SavingsGoalListEntry): string {
  if (forecast.isReached) {
    return "Cíl je splněný";
  }

  if (forecast.estimatedMonthKey !== null) {
    return `Splníte ${formatMonthLocative(forecast.estimatedMonthKey)}`;
  }

  return `Zbývá ${formatCurrency(forecast.remaining)}`;
}

/**
 * Dlaždice cíle na stránce Spoření (rozhodnutí 23). Kruh místo
 * vodorovné lišty odlišuje cíle (plní se) od rozpočtů (čerpají se).
 * Klik otevře detail cíle, akce se ukážou při najetí myší.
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

  return (
    <article
      className={cn(
        "group relative",
        "rounded-3xl",
        "bg-surface",
        "transition-colors",
        "hover:bg-surface-hover",
      )}
    >
      <div
        className={cn(
          "absolute right-3 top-3 z-10",
          "flex gap-1",
          "opacity-0 transition-opacity",
          "group-hover:opacity-100",
          "group-focus-within:opacity-100",
        )}
      >
        <PinButton
          pinned={goal.pinned}
          itemName={`cíl ${goal.name}`}
          disabled={isPinPending}
          onToggle={onTogglePin}
        />

        <button
          type="button"
          onClick={onEdit}
          className={cn(
            actionButtonClassName,
            "hover:bg-primary-subtle hover:text-primary",
          )}
          aria-label={`Upravit cíl ${goal.name}`}
        >
          <Edit2 size={15} />
        </button>

        <button
          type="button"
          onClick={onDelete}
          className={cn(
            actionButtonClassName,
            "hover:bg-danger-subtle hover:text-danger",
          )}
          aria-label={`Smazat cíl ${goal.name}`}
        >
          <Trash2 size={15} />
        </button>
      </div>

      <Link
        href={`/${walletId}/sporeni/${goal.id}`}
        className="flex h-full flex-col gap-4 p-5 md:p-6"
      >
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

        <div className="min-w-0">
          {/* Ikona cíle u názvu (S1b). */}
          <h2 className="flex min-w-0 items-center gap-2 text-lg font-black text-foreground">
            <CategoryIcon icon={goal.icon} color={goal.color} size={24} />

            <span className="truncate">{goal.name}</span>
          </h2>

          {/* Připnutí je vidět stále, tlačítka jen při najetí myší. */}
          {goal.pinned && (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-bold text-primary">
              <Pin size={12} aria-hidden="true" />
              Na Přehledu
            </p>
          )}

          {/*
           * Součet zaokrouhleně, zadaný cíl s haléři, když nějaké
           * má (rozhodnutí 22).
           */}
          <p className="mt-2 text-sm font-bold text-foreground-muted">
            <span className="text-xl font-black text-foreground">
              {formatCurrency(goal.currentAmount)}
            </span>{" "}
            z {formatExactCurrency(goal.targetAmount)}
          </p>

          <p className="mt-1 text-sm font-bold text-foreground-muted">
            <span className="sr-only">Naspořeno {progress} %. </span>
            {describeStatus(entry)}
          </p>
        </div>
      </Link>
    </article>
  );
}
