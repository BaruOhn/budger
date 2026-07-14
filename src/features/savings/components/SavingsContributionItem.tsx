import {
  Edit2,
  PlusCircle,
  Trash2,
} from "lucide-react";

import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { SavingsContributionItem as ItemType } from "../types";

export default function SavingsContributionItem({
  item,
  isLast,
  onEdit,
  onDelete,
}: {
  item: ItemType;
  isLast: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li
      className={cn(
        "group relative",
        "bg-surface",
        "transition-colors",
        "hover:bg-surface-hover",
      )}
    >
      {/* Quick actions */}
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
          )}
          aria-label={`Upravit vklad ${item.label}`}
        >
          <Edit2 size={16} />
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
          )}
          aria-label={`Smazat vklad ${item.label}`}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div
        className={cn(
          "grid min-h-20",
          "grid-cols-[auto_minmax(0,1fr)_auto]",
          "items-center gap-4",
          "px-4 py-4 md:px-6",
          "transition-[padding]",
          "group-hover:pr-28",
          "group-focus-within:pr-28",
        )}
      >
        <div
          className="
            flex size-11
            items-center justify-center
            rounded-3xl
            bg-success-subtle
            text-success
          "
        >
          <PlusCircle
            size={22}
            strokeWidth={2.5}
          />
        </div>

        <div className="min-w-0">
          <p className="truncate text-base font-extrabold text-foreground">
            {item.label}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-base font-black text-success md:text-lg">
            + {formatCurrency(item.amount)}
          </p>
        </div>
      </div>

      {!isLast && (
        <div className="absolute bottom-0 left-4 right-0 h-px bg-border md:left-6" />
      )}
    </li>
  );
}