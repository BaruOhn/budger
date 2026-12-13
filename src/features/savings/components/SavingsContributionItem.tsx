import AuthorBadge from "@/components/ui/AuthorBadge";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
} from "../savings-display";
import { SavingsContributionItem as ItemType } from "../types";

/**
 * Vklad nebo výběr v detailu cíle – stejný řádek jako transakce
 * v seznamu Transakcí (ikona spoření, nadpis, podtitulek, částka).
 * Částka je z pohledu cíle: vklad ho zvětší (+, zeleně), výběr zmenší.
 * Klik na řádek otevře úpravu, Smazat je v okně úpravy (rozhodnutí 27).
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

  // Pro čtečky celé označení, např. „vklad 2. prosince“.
  const itemName = `${title.toLowerCase()} ${item.dateLabel}`;

  return (
    <li className="group relative bg-surface transition-colors hover:bg-surface-hover">
      <div className="grid min-h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 md:px-6">
        {/* Stejná ikona jako u vkladů a výběrů v seznamu Transakcí. */}
        <AuthorBadge author={item.author}>
          <CategoryIcon
            icon={SAVINGS_MOVEMENT_ICON}
            color={SAVINGS_MOVEMENT_COLOR}
            size={40}
          />
        </AuthorBadge>

        <div className="min-w-0">
          {/* Tlačítko úpravy roztažené přes celý řádek. */}
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Upravit ${itemName}`}
            className={cn(
              ITEM_STRETCHED_CLASS,
              "block max-w-full break-words text-left text-[15px] md:text-base font-extrabold text-foreground",
            )}
          >
            {title}
          </button>

          <p className="mt-0.5 break-words text-sm font-semibold text-foreground-muted">
            {item.dateLabel}
          </p>
        </div>

        <p
          className={cn(
            "whitespace-nowrap text-right text-[15px] font-black md:text-lg",
            isDeposit ? "text-success" : "text-foreground",
          )}
        >
          {isDeposit ? "+ " : "− "}
          {formatCurrency(item.amount)}
        </p>
      </div>
    </li>
  );
}
