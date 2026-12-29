import MovementGroup from "@/features/transactions/components/MovementGroup";
import MovementRow from "@/features/transactions/components/MovementRow";
import { signedForGoal } from "@/lib/transaction-type";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
} from "../savings-display";
import type { SavingsMovement, SavingsMovementGroup } from "../types";

/**
 * Vykreslí vklady a výběry cíle po měsících od nejnovějšího. Částka je
 * z pohledu cíle, vklad ho zvětší, výběr zmenší.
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
        <MovementGroup
          key={group.id}
          title={group.monthLabel}
          amounts={group.items.map((item) =>
            signedForGoal(item.type, item.amount),
          )}
        >
          {group.items.map((item) => {
            const isDeposit = item.type === "deposit";
            const title = isDeposit ? "Vklad" : "Výběr";

            return (
              <MovementRow
                key={item.id}
                icon={SAVINGS_MOVEMENT_ICON}
                color={SAVINGS_MOVEMENT_COLOR}
                author={item.author}
                title={title}
                subtitle={item.dateLabel}
                amount={signedForGoal(item.type, item.amount)}
                tone={isDeposit ? "income" : "expense"}
                // Čtečkám dáme i datum, „Upravit vklad“ by se v seznamu opakovalo.
                editLabel={`Upravit ${title.toLowerCase()} ${item.dateLabel}`}
                onEdit={() => onEditMovement(item)}
              />
            );
          })}
        </MovementGroup>
      ))}
    </div>
  );
}
