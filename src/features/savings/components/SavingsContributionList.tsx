import SavingsContributionGroup from "./SavingsContributionGroup";

import {
  SavingsContributionGroup as GroupType,
  SavingsContributionItem as ItemType,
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
    // Dolní odsazení přidává stránka detailu (pb-12).
    <section className="space-y-6">
      {groups.map((group) => (
        <SavingsContributionGroup
          key={group.id}
          group={group}
          onEditContribution={onEditContribution}
          onDeleteContribution={onDeleteContribution}
        />
      ))}
    </section>
  );
}
