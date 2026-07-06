import SavingsContributionItem from "./SavingsContributionItem";
import { SavingsContributionGroup as SavingsContributionGroupType, SavingsContributionItem as SavingsContributionItemType } from "../types";

export default function SavingsContributionGroup({
  group,
  onEditContribution,
  onDeleteContribution,
}: {
  group: SavingsContributionGroupType;
  onEditContribution: (item: SavingsContributionItemType) => void;
  onDeleteContribution: (contributionId: string) => void;
}) {
  return (
    <div>
      <h3 className="mb-3 px-2 text-sm font-black uppercase tracking-widest text-foreground-muted">
        {group.monthLabel}
      </h3>

      <ul className="overflow-hidden rounded-l-4xl bg-surface shadow-sm">
        {group.items.map((item, index) => (
          <SavingsContributionItem
            key={item.id}
            item={item}
            isLast={index === group.items.length - 1}
            onEdit={() => onEditContribution(item)}
            onDelete={() => onDeleteContribution(item.id)}
          />
        ))}
      </ul>
    </div>
  );
}