import type { SavingsMovement, SavingsMovementGroup } from "../types";
import SavingsMovementMonth from "./SavingsMovementMonth";

/**
 * Vykreslí vklady a výběry cíle po měsících od nejnovějšího.
 */
export default function SavingsMovementList({
  groups,
  onEditMovement,
}: {
  groups: SavingsMovementGroup[];
  onEditMovement: (item: SavingsMovement) => void;
}) {
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <SavingsMovementMonth
          key={group.id}
          group={group}
          onEditMovement={onEditMovement}
        />
      ))}
    </div>
  );
}
