import { TEXT } from "@/components/ui/typography";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type {
  SavingsContributionGroup as SavingsContributionGroupType,
  SavingsContributionItem as SavingsContributionItemType,
} from "../types";
import SavingsContributionItem from "./SavingsContributionItem";

/**
 * Vykreslí pohyby jednoho měsíce stejně jako den v seznamu Transakcí:
 * nadpis se součtem vpravo a pod ním řádky.
 */
export default function SavingsContributionGroup({
  group,
  onEditContribution,
}: {
  group: SavingsContributionGroupType;
  onEditContribution: (item: SavingsContributionItemType) => void;
}) {
  // Součet měsíce počítáme z pohledu cíle, vklady minus výběry.
  const total = roundMoneyAmount(
    group.items.reduce(
      (sum, item) =>
        sum + (item.type === "deposit" ? item.amount : -item.amount),
      0,
    ),
  );

  return (
    <section>
      <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
        <h2 className={cn(TEXT.strong, "text-foreground-muted")}>
          {group.monthLabel}
        </h2>

        {/* Součet ukážeme až u dvou pohybů, u jediného by jen opakoval jeho částku. */}
        {group.items.length > 1 && (
          <span
            className={cn(
              TEXT.strong,
              "whitespace-nowrap",
              total > 0
                ? "text-success"
                : total < 0
                  ? "text-foreground"
                  : "text-foreground-muted",
            )}
          >
            {total > 0 ? "+ " : total < 0 ? "− " : ""}
            {formatCurrency(Math.abs(total))}
          </span>
        )}
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-bleed bg-surface">
        {group.items.map((item) => (
          <SavingsContributionItem
            key={item.id}
            item={item}
            onEdit={() => onEditContribution(item)}
          />
        ))}
      </ul>
    </section>
  );
}
