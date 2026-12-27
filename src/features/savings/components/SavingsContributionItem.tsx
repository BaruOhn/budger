import AuthorBadge from "@/components/ui/AuthorBadge";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { TEXT } from "@/components/ui/typography";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { formatSignedCurrency } from "@/lib/formatters";
import { signedForGoal } from "@/lib/transaction-type";
import { cn } from "@/lib/utils";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
} from "../savings-display";
import type { SavingsContributionItem as ItemType } from "../types";

/**
 * Vykreslí vklad nebo výběr v detailu cíle stejně jako řádek v seznamu
 * Transakcí. Částka je z pohledu cíle, vklad ho zvětší, výběr zmenší.
 * Klik na řádek otevře úpravu.
 */
export default function SavingsContributionItem({
  item,
  onEdit,
}: {
  item: ItemType;
  onEdit: () => void;
}) {
  const isDeposit = item.type === "deposit";
  const title = isDeposit ? "Vklad" : "Výběr";
  // Čtečkám dáme celé označení, např. „vklad 2. prosince“, samotné datum nestačí.
  const itemName = `${title.toLowerCase()} ${item.dateLabel}`;

  return (
    <li className="group relative bg-surface transition-colors hover:bg-surface-hover">
      <div className="grid min-h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 md:px-6">
        <AuthorBadge author={item.author}>
          <CategoryIcon
            icon={SAVINGS_MOVEMENT_ICON}
            color={SAVINGS_MOVEMENT_COLOR}
            size={40}
          />
        </AuthorBadge>

        <div className="min-w-0">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Upravit ${itemName}`}
            className={cn(
              ITEM_STRETCHED_CLASS,
              TEXT.item,
              "block max-w-full wrap-break-word text-left text-foreground",
            )}
          >
            {title}
          </button>

          <p
            className={cn(
              TEXT.text,
              "mt-0.5 wrap-break-word text-foreground-muted",
            )}
          >
            {item.dateLabel}
          </p>
        </div>

        <p
          className={cn(
            TEXT.heading,
            "whitespace-nowrap text-right",
            isDeposit ? "text-success" : "text-foreground",
          )}
        >
          {formatSignedCurrency(signedForGoal(item.type, item.amount))}
        </p>
      </div>
    </li>
  );
}
