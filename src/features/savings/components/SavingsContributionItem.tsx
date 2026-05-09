import { PlusCircle, Edit2, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/formatters";
import { SavingsContributionItem as ItemType } from "../types";

export default function SavingsContributionItem({
  item,
  isLast,
  onEdit,
  onDelete
}: {
  item: ItemType;
  isLast: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="group relative bg-surface rounded-l-4xl transition-colors hover:bg-surface-hover/80">
      
      {/* Tlačítka zjevena on hover */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 bg-surface-hover/80 pl-4 z-10">
        <button onClick={onEdit} className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-muted hover:text-accent hover:bg-background/50">
          <Edit2 size={16} />
        </button>
        <button onClick={onDelete} className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-muted hover:text-error hover:bg-background/50">
          <Trash2 size={16} />
        </button>
      </div>

      <div className="grid min-h-20 grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-4 md:px-6 group-hover:pr-28 transition-all">
        <div className="flex h-11 w-11 items-center justify-center rounded-full text-accent bg-accent/5">
          <PlusCircle size={22} strokeWidth={2.5} />
        </div>

        <div className="min-w-0">
          <p className="truncate text-base font-extrabold text-foreground">
            {item.label}
          </p>
        </div>

        <div className="text-right">
          <p className="text-base font-black text-foreground md:text-lg">
            {formatCurrency(item.amount)}
          </p>
        </div>
      </div>

      {!isLast && (
        <div className="absolute bottom-0 left-4 right-0 h-px bg-border/50 md:left-6" />
      )}
    </li>
  );
}