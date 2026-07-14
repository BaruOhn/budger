import SavingsContributionItem from "./SavingsContributionItem";

import {
  SavingsContributionGroup as SavingsContributionGroupType,
  SavingsContributionItem as SavingsContributionItemType,
} from "../types";

export default function SavingsContributionGroup({
  group,
  onEditContribution,
  onDeleteContribution,
}: {
  group: SavingsContributionGroupType;
  onEditContribution: (
    item: SavingsContributionItemType,
  ) => void;
  onDeleteContribution: (
    contributionId: string,
  ) => void;
}) {
  return (
    <section>
      <div className="px-4 py-3 md:px-6">
        <h3 className="text-sm font-black uppercase tracking-widest text-foreground-muted">
          {group.monthLabel}
        </h3>
      </div>

      <ul className="overflow-hidden rounded-3xl border border-border bg-surface">
        {group.items.map(
          (item, index) => (
            <SavingsContributionItem
              key={item.id}
              item={item}
              isLast={
                index ===
                group.items.length - 1
              }
              onEdit={() =>
                onEditContribution(
                  item,
                )
              }
              onDelete={() =>
                onDeleteContribution(
                  item.id,
                )
              }
            />
          ),
        )}
      </ul>
    </section>
  );
}