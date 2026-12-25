import type {
  SavingsContributionGroup as GroupType,
  SavingsContributionItem as ItemType,
} from "../types";
import SavingsContributionGroup from "./SavingsContributionGroup";

/**
 * Vykreslí vklady a výběry cíle po měsících od nejnovějšího.
 */
export default function SavingsContributionList({
  groups,
  onEditContribution,
}: {
  groups: GroupType[];
  onEditContribution: (item: ItemType) => void;
}) {
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <SavingsContributionGroup
          key={group.id}
          group={group}
          onEditContribution={onEditContribution}
        />
      ))}
    </div>
  );
}
