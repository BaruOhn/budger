import { PlusCircle } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { SavingsContributionItem as SavingsContributionItemType } from "@/types/savings";

export default function SavingsContributionItem({
  item,
  isLast,
}: {
  item: SavingsContributionItemType;
  isLast: boolean;
}) {
  return (
    <li className="relative bg-surface rounded-l-4xl">
      <div className="grid min-h-20 grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-4 md:px-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-full text-foreground/85">
          <PlusCircle size={22} />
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
        <div className="absolute bottom-0 left-4 right-0 h-px bg-secondary md:left-6" />
      )}
    </li>
  );
}