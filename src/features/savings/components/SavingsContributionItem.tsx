import { PlusCircle } from "lucide-react";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { SavingsContributionItem as SavingsContributionItemType } from "../types";

export default function SavingsContributionItem({
  item,
  isLast,
}: {
  item: SavingsContributionItemType;
  isLast: boolean;
}) {
  return (
    <li className="relative bg-surface rounded-l-4xl transition-colors hover:bg-surface-hover/50">
      <div className="grid min-h-20 grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-4 md:px-6">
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