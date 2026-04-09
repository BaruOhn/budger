import TransactionListItem from "@/components/transactions/TransactionListItem";
import { TransactionGroup } from "@/types/transactions";

export default function TransactionList({
  groups,
}: {
  groups: TransactionGroup[];
}) {
  return (
    <section className="ml-4 overflow-hidden pb-17">
      {groups.map((group) => (
        <div key={group.id}>
          <div className="bg-background px-4 py-2.5 md:px-6">
            <p className="text-sm font-extrabold text-foreground/75">
              {group.dateLabel}
            </p>
          </div>

          <ul>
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