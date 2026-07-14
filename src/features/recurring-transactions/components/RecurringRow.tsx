import {
  CalendarDays,
  Edit2,
  Trash2,
} from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import {
  formatCurrency,
} from "@/lib/formatters";

import { cn } from "@/lib/utils";

import type {
  RecurrenceFrequency,
  RecurringTransaction,
} from "../types";

const frequencyLabels: Record<
  RecurrenceFrequency,
  string
> = {
  daily: "Denně",
  weekly: "Týdně",
  monthly: "Měsíčně",
  yearly: "Ročně",
};

export default function RecurringRow({
  item,
  onEdit,
  onDelete,
}: {
  item: RecurringTransaction;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isIncome =
    item.type === "income";

  const nextPaymentDate =
    new Date(
      item.nextDate,
    ).toLocaleDateString(
      "cs-CZ",
    );

  return (
    <div
      className={cn(
        "group relative",
        "flex items-center justify-between",
        "gap-4 px-4 py-4",
        "transition-colors",
        "hover:bg-surface-hover",
        "md:px-6",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1",
          "items-center gap-4",
          "transition-[padding]",
          "group-hover:pr-24",
          "group-focus-within:pr-24",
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
              {
                frequencyLabels[
                  item.frequency
                ]
              }
            </span>

            <span className="flex items-center gap-1.5 text-xs font-bold text-foreground-muted">
              <CalendarDays
                size={13}
                aria-hidden
                className="text-foreground-disabled"
              />

              Příště{" "}
              {nextPaymentDate}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p
            className={cn(
              "whitespace-nowrap",
              "text-base font-black",

              isIncome
                ? "text-success"
                : "text-foreground",
            )}
          >
            {isIncome && "+ "}

            {formatCurrency(
              item.amount,
            )}
          </p>
        </div>
      </div>

      <div
        className={cn(
          "absolute right-4 top-1/2 z-10",
          "flex -translate-y-1/2 items-center gap-1",
          "rounded-3xl",
          "bg-surface p-1",
          "opacity-0",
          "transition-opacity",
          "group-hover:opacity-100",
          "group-focus-within:opacity-100",
        )}
      >
        <button
          type="button"
          onClick={onEdit}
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
          )}
          aria-label={`Upravit platbu ${item.label}`}
        >
          <Edit2
            size={16}
            aria-hidden
          />
        </button>

        <button
          type="button"
          onClick={onDelete}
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
          )}
          aria-label={`Smazat platbu ${item.label}`}
        >
          <Trash2
            size={16}
            aria-hidden
          />
        </button>
      </div>
    </div>
  );
}