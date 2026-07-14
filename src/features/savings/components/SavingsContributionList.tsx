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
  onEditContribution: (
    item: ItemType,
  ) => void;
  onDeleteContribution: (
    id: string,
  ) => void;
}) {
  return (
    <section className="space-y-6 pb-24">
      {groups.map((group) => (
        <SavingsContributionGroup
          key={group.id}
          group={group}
          onEditContribution={
            onEditContribution
          }
          onDeleteContribution={
            onDeleteContribution
          }
        />
      ))}
    </section>
  );
}