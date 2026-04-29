import TransactionListItem from "./TransactionListItem";
import { TransactionGroup } from "../types";

export default function TransactionList({
  groups,
}: {
  groups: TransactionGroup[];
}) {
  return (
    <section className="overflow-hidden pb-16">
      {groups.map((group) => (
        <div key={group.id}>
          <div className="bg-background px-4 py-3 md:px-6">
            <p className="text-sm font-extrabold text-foreground-muted">
              {group.dateLabel}
            </p>
          </div>

          <ul className="flex flex-col">
            {group.items.map((transaction) => (
              <TransactionListItem
                key={transaction.id}
                transaction={transaction}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}