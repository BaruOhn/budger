import { roundMoneyAmount } from "@/lib/amount";
import { formatExactCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import SavingsContributionItem from "./SavingsContributionItem";

import {
  SavingsContributionGroup as SavingsContributionGroupType,
  SavingsContributionItem as SavingsContributionItemType,
} from "../types";

/**
 * Pohyby jednoho měsíce – stejně jako den v seznamu Transakcí:
 * nadpis se součtem vpravo a pod ním řádky oddělené čarou.
 */
export default function SavingsContributionGroup({
  group,
  onEditContribution,
  onDeleteContribution,
}: {
  group: SavingsContributionGroupType;
  onEditContribution: (item: SavingsContributionItemType) => void;
  onDeleteContribution: (contributionId: string) => void;
}) {
  // Kolik se za měsíc do cíle odložilo (vklady − výběry).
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
        <h2 className="text-sm font-extrabold text-foreground-muted">
          {group.monthLabel}
        </h2>

        {/*
         * Součet jen u dvou a více pohybů – u jediného by opakoval jeho
         * částku (rozhodnuto 4. 12. 2026). Znaménko jako v Transakcích.
         */}
        {group.items.length > 1 && (
          <span
            className={cn(
              "whitespace-nowrap text-sm font-extrabold",
              total > 0
                ? "text-success"
                : total < 0
                  ? "text-foreground"
                  : "text-foreground-muted",
            )}
          >
            {total > 0 ? "+ " : total < 0 ? "− " : ""}
            {formatExactCurrency(Math.abs(total))}
          </span>
        )}
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-l-3xl bg-surface">
        {group.items.map((item) => (
          <SavingsContributionItem
            key={item.id}
            item={item}
            onEdit={() => onEditContribution(item)}
            onDelete={() => onDeleteContribution(item.id)}
          />
        ))}
      </ul>
    </section>
  );
}
