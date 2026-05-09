"use client";

import TransactionIcon from "./TransactionIcon";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { TransactionItem } from "../types";
import { Edit2, Trash2 } from "lucide-react";

export default function TransactionListItem({
  transaction,
  onEdit,
  onDelete
}: {
  transaction: TransactionItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li
      className="group relative bg-surface first:rounded-tl-4xl last:rounded-bl-4xl 
        before:absolute before:bottom-0 before:right-0 before:h-px before:bg-secondary 
        before:left-4 md:before:left-6 last:before:hidden hover:bg-surface-hover transition-colors"
    >
      {/* Skryté menu akcí, zjeví se při najetí myší */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 bg-surface-hover pl-4">
        <button onClick={onEdit} className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-muted hover:text-accent hover:bg-background/50">
          <Edit2 size={16} />
        </button>
        <button onClick={onDelete} className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-muted hover:text-error hover:bg-background/50">
          <Trash2 size={16} />
        </button>
      </div>

      {/* Při najetí myší na PC lehce odsuneme částku, aby nepřekážela tlačítkům */}
      <div className="grid min-h-20 grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-4 md:px-6 group-hover:pr-28 transition-all">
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