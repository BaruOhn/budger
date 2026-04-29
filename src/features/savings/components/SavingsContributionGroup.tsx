import SavingsContributionItem from "./SavingsContributionItem";
import { SavingsContributionGroup as SavingsContributionGroupType } from "../types";

export default function SavingsContributionGroup({
  group,
}: {
  group: SavingsContributionGroupType;
}) {
  return (
    <div className="space-y-1">
      {/* Hlavička skupiny (Měsíc/Období) */}
      <div className="bg-background px-4 py-3 md:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
          {group.monthLabel}
        </p>
      </div>

      {/* Seznam položek v rámci měsíce */}
      <ul className="overflow-hidden rounded-l-4xl bg-surface shadow-sm">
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