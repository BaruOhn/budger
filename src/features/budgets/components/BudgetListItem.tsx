import Link from "next/link";

import { ChevronRight, Edit2, Pin, Trash2 } from "lucide-react";

import PinButton from "@/components/ui/PinButton";

import ProgressBar from "@/components/ui/ProgressBar";

import { roundMoneyAmount } from "@/lib/amount";
import {
  calculatePercentage,
  formatCurrency,
  formatExactCurrency,
} from "@/lib/formatters";

import { cn } from "@/lib/utils";
import { BudgetItem } from "../types";

export default function BudgetListItem({
  budget,
  walletId,
  onEdit,
  onDelete,
  onTogglePin,
  isPinPending = false,
}: {
  budget: BudgetItem;
  walletId: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onTogglePin?: () => void;
  isPinPending?: boolean;
}) {
  const progress = calculatePercentage(budget.spentAmount, budget.totalAmount);

  /*
   * Červená jen pro problém (rozhodnutí 19): až překročený limit, ne už
   * blízko něj. Procenta jsou oříznutá na 100, proto se porovnávají částky.
   */
  const isOverLimit =
    roundMoneyAmount(budget.spentAmount - budget.totalAmount) > 0;

  return (
    <article
      className={cn(
        "group relative overflow-hidden",
        "rounded-l-3xl",
        "bg-surface",
        "transition-colors",
        "hover:bg-surface-hover",
      )}
    >
      <div
        className={cn(
          "absolute right-4 top-4 z-10",
          "flex gap-1",
          "opacity-0 transition-opacity",
          "group-hover:opacity-100",
          "group-focus-within:opacity-100",
        )}
      >
        {onTogglePin && (
          <PinButton
            pinned={budget.pinned}
            itemName={`rozpočet ${budget.name}`}
            disabled={isPinPending}
            onToggle={onTogglePin}
          />
        )}

        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className={cn(
              "flex size-10 items-center justify-center",
              "rounded-full",
              "bg-surface-subtle text-foreground-muted",
              "transition-colors",
              "hover:bg-primary-subtle",
              "hover:text-primary",
            )}
            aria-label={`Upravit rozpočet ${budget.name}`}
          >
            <Edit2 size={16} />
          </button>
        )}

        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className={cn(
              "flex size-10 items-center justify-center",
              "rounded-full",
              "bg-surface-subtle text-foreground-muted",
              "transition-colors",
              "hover:bg-danger-subtle",
              "hover:text-danger",
            )}
            aria-label={`Smazat rozpočet ${budget.name}`}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <Link
        href={`/${walletId}/rozpocty/${budget.id}`}
        className="block h-full px-5 py-6 md:px-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {/* Název jako nadpis karty, ne verzálkami (R3). */}
            <h2 className="truncate text-lg font-black text-foreground">
              {budget.name}
            </h2>

            {/* Připnutí je vidět stále, tlačítka jen při najetí myší. */}
            {budget.pinned && (
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-bold text-primary">
                <Pin size={12} aria-hidden="true" />
                Na Přehledu
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <p className="text-3xl font-black tracking-tight text-foreground">
                {formatCurrency(budget.spentAmount)}
              </p>

              {/*
               * Velké číslo je utracená částka, ne zbývající. Součet je
               * zaokrouhlený, zadaný limit s haléři, když nějaké má (R3).
               */}
              <p className="text-sm font-bold text-foreground-muted">
                utraceno z {formatExactCurrency(budget.totalAmount)}
              </p>
            </div>
          </div>

          <span
            className={cn(
              "flex size-10 shrink-0",
              "items-center justify-center",
              "rounded-full",
              "text-foreground-muted",
              "transition-[transform,color]",
              "group-hover:translate-x-1",
              "group-hover:text-primary",
            )}
          >
            <ChevronRight size={24} />
          </span>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex justify-between text-xs font-black uppercase tracking-wide text-foreground-muted">
            <span>Stav čerpání</span>

            <span className={cn(isOverLimit && "text-danger")}>
              {progress} %
            </span>
          </div>

          <ProgressBar
            value={progress}
            tone={isOverLimit ? "danger" : "default"}
            className="h-3"
          />
        </div>

        {budget.note && (
          <p className="mt-4 text-sm font-bold italic text-foreground-muted">
            {budget.note}
          </p>
        )}
      </Link>
    </article>
  );
}
