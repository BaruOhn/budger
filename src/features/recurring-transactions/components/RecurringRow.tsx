import { CalendarDays, Edit2, Pause, Play, Square, Trash2 } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/dateOnly";

import { formatCurrency } from "@/lib/formatters";

import { cn } from "@/lib/utils";

import type {
  RecurrenceFrequency,
  RecurringTransaction,
  RecurringTransactionStatus,
} from "../types";

export type RecurringRowAction = "pause" | "resume" | "end" | "delete";

const frequencyLabels: Record<RecurrenceFrequency, string> = {
  daily: "Denně",

  weekly: "Týdně",

  monthly: "Měsíčně",

  yearly: "Ročně",
};

const statusLabels: Record<RecurringTransactionStatus, string> = {
  ACTIVE: "Aktivní",

  PAUSED: "Pozastaveno",

  ENDED: "Ukončeno",
};

function formatDateOnly(value: DateOnlyString): string {
  return dateOnlyToUtcDate(value).toLocaleDateString("cs-CZ", {
    day: "numeric",

    month: "numeric",

    year: "numeric",

    timeZone: "UTC",
  });
}

export default function RecurringRow({
  item,
  pendingAction,
  onEdit,
  onPause,
  onResume,
  onEnd,
  onDelete,
}: {
  item: RecurringTransaction;

  pendingAction: RecurringRowAction | null;

  onEdit: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onDelete: () => void;
}) {
  const isIncome = item.type === "income";

  const isPending = pendingAction !== null;

  const canEdit = item.status !== "ENDED";

  const canPause = item.status === "ACTIVE";

  const canResume = item.status === "PAUSED";

  /*
   * Plán bez historie lze smazat.
   * Plán s historií se nejprve ukončuje
   * a smazat ho lze až z archivu.
   */
  const canEnd = !item.canDelete && item.status !== "ENDED";

  const canDelete = item.canDelete;

  const hasActions = canEdit || canPause || canResume || canEnd || canDelete;

  const nextPaymentDate = formatDateOnly(item.nextDate);

  const endDate = item.endsAt ? formatDateOnly(item.endsAt) : null;

  const scheduleLabel =
    item.status === "ACTIVE"
      ? `Příště ${nextPaymentDate}`
      : item.status === "PAUSED"
        ? `Další termín ${nextPaymentDate}`
        : endDate
          ? `Ukončeno k ${endDate}`
          : "Ukončeno";

  return (
    <div
      className={cn(
        "group relative",
        "flex items-center justify-between",
        "gap-3 px-4 py-4",
        "transition-colors",
        "hover:bg-surface-hover",
        "md:gap-4 md:px-6",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1",
          "items-center gap-4",
          "transition-[padding]",

          hasActions && "md:group-hover:pr-36",

          hasActions && "md:group-focus-within:pr-36",
        )}
      >
        <CategoryIcon
          icon={item.categoryIcon}
          color={item.categoryColor}
          size={40}
        />

        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-extrabold text-foreground">
            {item.label}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className="
                inline-flex items-center
                rounded-full
                bg-primary-subtle
                px-2.5 py-1
                text-[10px] font-black
                uppercase tracking-wider
                text-primary
              "
            >
              {frequencyLabels[item.frequency]}
            </span>

            <span
              className={cn(
                "inline-flex items-center",
                "rounded-full",
                "px-2.5 py-1",
                "text-[10px] font-black",
                "uppercase tracking-wider",

                item.status === "ACTIVE" && "bg-success-subtle text-success",

                item.status === "PAUSED" && "bg-primary-subtle text-primary",

                item.status === "ENDED" &&
                  "bg-surface-subtle text-foreground-muted",
              )}
            >
              {statusLabels[item.status]}
            </span>

            <span className="flex items-center gap-1.5 text-xs font-bold text-foreground-muted">
              <CalendarDays
                size={13}
                aria-hidden
                className="text-foreground-disabled"
              />

              {scheduleLabel}
            </span>

            {item.status !== "ENDED" && endDate && (
              <span className="text-xs font-bold text-foreground-muted">
                Do {endDate}
              </span>
            )}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p
            className={cn(
              "whitespace-nowrap",
              "text-base font-black",

              isIncome ? "text-success" : "text-foreground",
            )}
          >
            {isIncome ? "+" : "− "}

            {formatCurrency(item.amount)}
          </p>
        </div>
      </div>

      {hasActions && (
        <div
          className={cn(
            /*
             * Na dotykových zařízeních jsou
             * akce viditelné v běžném toku.
             */
            "flex shrink-0 items-center gap-1",
            "rounded-3xl",
            "bg-surface p-1",

            /*
             * Na větších obrazovkách se zobrazí
             * při hoveru nebo práci s klávesnicí.
             */
            "md:absolute md:right-4 md:top-1/2 md:z-10",
            "md:-translate-y-1/2",
            "md:opacity-0",
            "md:transition-opacity",
            "md:group-hover:opacity-100",
            "md:group-focus-within:opacity-100",
          )}
          aria-busy={isPending}
        >
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              disabled={isPending}
              className={cn(
                "flex size-9 items-center justify-center",
                "rounded-3xl",
                "text-foreground-muted",
                "transition-colors",
                "hover:bg-primary-subtle",
                "hover:text-primary",
                "focus-visible:outline-none",
                "focus-visible:ring-2",
                "focus-visible:ring-focus-ring",
                "disabled:cursor-not-allowed",
                "disabled:opacity-50",
              )}
              aria-label={`Upravit platbu ${item.label}`}
              title="Upravit"
            >
              <Edit2 size={16} aria-hidden />
            </button>
          )}

          {canPause && (
            <button
              type="button"
              onClick={onPause}
              disabled={isPending}
              className={cn(
                "flex size-9 items-center justify-center",
                "rounded-3xl",
                "text-foreground-muted",
                "transition-colors",
                "hover:bg-primary-subtle",
                "hover:text-primary",
                "focus-visible:outline-none",
                "focus-visible:ring-2",
                "focus-visible:ring-focus-ring",
                "disabled:cursor-not-allowed",
                "disabled:opacity-50",
              )}
              aria-label={`Pozastavit platbu ${item.label}`}
              title="Pozastavit"
            >
              <Pause size={16} aria-hidden />
            </button>
          )}

          {canResume && (
            <button
              type="button"
              onClick={onResume}
              disabled={isPending}
              className={cn(
                "flex size-9 items-center justify-center",
                "rounded-3xl",
                "text-foreground-muted",
                "transition-colors",
                "hover:bg-success-subtle",
                "hover:text-success",
                "focus-visible:outline-none",
                "focus-visible:ring-2",
                "focus-visible:ring-focus-ring",
                "disabled:cursor-not-allowed",
                "disabled:opacity-50",
              )}
              aria-label={`Obnovit platbu ${item.label}`}
              title="Obnovit"
            >
              <Play size={16} aria-hidden />
            </button>
          )}

          {canEnd && (
            <button
              type="button"
              onClick={onEnd}
              disabled={isPending}
              className={cn(
                "flex size-9 items-center justify-center",
                "rounded-3xl",
                "text-foreground-muted",
                "transition-colors",
                "hover:bg-danger-subtle",
                "hover:text-danger",
                "focus-visible:outline-none",
                "focus-visible:ring-2",
                "focus-visible:ring-danger/40",
                "disabled:cursor-not-allowed",
                "disabled:opacity-50",
              )}
              aria-label={`Ukončit platbu ${item.label}`}
              title="Ukončit"
            >
              <Square size={15} aria-hidden />
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={isPending}
              className={cn(
                "flex size-9 items-center justify-center",
                "rounded-3xl",
                "text-foreground-muted",
                "transition-colors",
                "hover:bg-danger-subtle",
                "hover:text-danger",
                "focus-visible:outline-none",
                "focus-visible:ring-2",
                "focus-visible:ring-danger/40",
                "disabled:cursor-not-allowed",
                "disabled:opacity-50",
              )}
              aria-label={`Smazat platbu ${item.label}`}
              title="Smazat"
            >
              <Trash2 size={16} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
