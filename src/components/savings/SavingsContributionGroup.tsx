import SavingsContributionItem from "@/components/savings/SavingsContributionItem";
import { SavingsContributionGroup as SavingsContributionGroupType } from "@/types/savings";

export default function SavingsContributionGroup({
  group,
}: {
  group: SavingsContributionGroupType;
}) {
  return (
    <div>
      <div className="bg-background px-4 py-2.5 md:px-6">
        <p className="text-sm font-extrabold text-foreground/75">
          {group.monthLabel}
        </p>
      </div>

      <ul className="bg-surface rounded-l-4xl">
        {group.items.map((item, index) => (
          <SavingsContributionItem
            key={item.id}
            item={item}
            isLast={index === group.items.length - 1}
          />
        ))}
      </ul>
    </div>
  );
}