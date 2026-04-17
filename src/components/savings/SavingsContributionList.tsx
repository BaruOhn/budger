import SavingsContributionGroup from "@/components/savings/SavingsContributionGroup";
import { SavingsContributionGroup as SavingsContributionGroupType } from "@/types/savings";

export default function SavingsContributionList({
  groups,
}: {
  groups: SavingsContributionGroupType[];
}) {
  return (
    <section className="ml-4 overflow-hidden pb-24">
      {groups.map((group) => (
        <SavingsContributionGroup key={group.id} group={group} />
      ))}
    </section>
  );
}