import SavingsContributionItem from "./SavingsContributionItem";
import { 
  SavingsContributionGroup as GroupType, 
  SavingsContributionItem as ItemType 
} from "../types";

export default function SavingsContributionList({
  groups,
  onEditContribution,   
  onDeleteContribution, 
}: {
  groups: GroupType[];
  onEditContribution: (item: ItemType) => void;
  onDeleteContribution: (id: string) => void;
}) {
  return (
    <section className="overflow-hidden pb-24">
      {groups.map((group) => (
        <div key={group.id} className="mb-6">
          <div className="bg-background px-4 py-3 md:px-6">
            <p className="text-sm font-extrabold text-foreground-muted uppercase tracking-widest">
              {group.monthLabel}
            </p>
          </div>

          <ul className="bg-surface rounded-l-4xl shadow-sm">
            {group.items.map((item, index) => (
              <SavingsContributionItem
                key={item.id}
                item={item}
                isLast={index === group.items.length - 1}
                // PŘIDÁNO: Předáváme akce konkrétní položce
                onEdit={() => onEditContribution(item)}
                onDelete={() => onDeleteContribution(item.id)}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}