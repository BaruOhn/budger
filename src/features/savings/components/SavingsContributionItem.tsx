import { Edit2, Trash2 } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { formatExactCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
} from "../savings-display";
import { SavingsContributionItem as ItemType } from "../types";

const actionButtonClassName = cn(
  "flex size-9 items-center justify-center",
  "rounded-3xl",
  "text-foreground-muted",
  "transition-colors",
);

/**
 * Vklad nebo výběr v detailu cíle – stejný řádek jako transakce
 * v seznamu Transakcí (ikona spoření, nadpis, podtitulek, částka).
 * Částka je z pohledu cíle: vklad ho zvětší (+, zeleně), výběr zmenší.
 */
export default function SavingsContributionItem({
  item,
  onEdit,
  onDelete,
}: {
  item: ItemType;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isDeposit = item.type === "deposit";

  const title = isDeposit ? "Vklad" : "Výběr";

  // Pro čtečky celé označení, např. „vklad 2. prosince“.
  const itemName = `${title.toLowerCase()} ${item.dateLabel}`;

  return (
    <li className="group relative bg-surface transition-colors hover:bg-surface-hover">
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
            actionButtonClassName,
            "hover:bg-primary-subtle hover:text-primary",
          )}
          aria-label={`Upravit ${itemName}`}
        >
          <Edit2 size={16} />
        </button>

        <button
          type="button"
          onClick={onDelete}
          className={cn(
            actionButtonClassName,
            "hover:bg-danger-subtle hover:text-danger",
          )}
          aria-label={`Smazat ${itemName}`}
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
        {/* Stejná ikona jako u vkladů a výběrů v seznamu Transakcí. */}
        <CategoryIcon
          icon={SAVINGS_MOVEMENT_ICON}
          color={SAVINGS_MOVEMENT_COLOR}
          size={40}
        />

        <div className="min-w-0">
          <p className="truncate text-base font-extrabold text-foreground">
            {title}
          </p>

          <p className="mt-0.5 truncate text-sm font-semibold text-foreground-muted">
            {item.dateLabel}
          </p>
        </div>

        <div className="shrink-0 text-right">
          {/* Jednotlivá částka s haléři, když nějaké má (rozhodnutí 22). */}
          <p
            className={cn(
              "whitespace-nowrap text-base font-black md:text-lg",
              isDeposit ? "text-success" : "text-foreground",
            )}
          >
            {isDeposit ? "+ " : "− "}
            {formatExactCurrency(item.amount)}
          </p>
        </div>
      </div>
    </li>
  );
}
