import SavingsContributionGroup from "./SavingsContributionGroup";

import {
  SavingsContributionGroup as GroupType,
  SavingsContributionItem as ItemType,
} from "../types";

export default function SavingsContributionList({
  groups,
  onEditContribution,
}: {
  groups: GroupType[];
  onEditContribution: (item: ItemType) => void;
}) {
  return (
    // Dolní odsazení přidává layout (`AppShell`, FE-1).
    <section className="space-y-6">
      {groups.map((group) => (
        <SavingsContributionGroup
          key={group.id}
          group={group}
          onEditContribution={onEditContribution}
        />
      ))}
    </section>
  );
}
