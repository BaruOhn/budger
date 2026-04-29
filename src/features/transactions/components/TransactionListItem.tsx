import TransactionIcon from "./TransactionIcon";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { TransactionItem } from "../types";

export default function TransactionListItem({
  transaction,
}: {
  transaction: TransactionItem;
}) {
  return (
    <li
      className="relative bg-surface first:rounded-tl-4xl last:rounded-bl-4xl 
        before:absolute before:bottom-0 before:right-0 before:h-px before:bg-secondary 
        before:left-4 md:before:left-6 last:before:hidden"
    >
      <div className="grid min-h-20 grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-4 md:px-6">
        <TransactionIcon icon={transaction.icon} type={transaction.type} />

        <div className="min-w-0">
          <p className="truncate text-base font-extrabold text-foreground">
            {transaction.title}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-foreground-muted">
            {transaction.category}
          </p>
        </div>

        <div className="text-right">
          <p
            className={cn(
              "text-base font-black md:text-lg",
              transaction.type === "income" ? "text-success" : "text-foreground"
            )}
          >
            {transaction.type === "income" && "+ "}
            {formatCurrency(transaction.amount)}
          </p>
        </div>
      </div>
    </li>
  );
}