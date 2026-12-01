"use client";

import { Edit2, Trash2 } from "lucide-react";

import TransactionIcon from "./TransactionIcon";

import { formatCurrency } from "@/lib/formatters";

import { cn } from "@/lib/utils";

import { addsToWallet } from "@/lib/transaction-type";

import { TransactionItem } from "../types";

export default function TransactionListItem({
  transaction,
  onEdit,
  onDelete,
}: {
  transaction: TransactionItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  // Příjem a výběr ze spoření přidávají volné peníze.
  const isIncome = addsToWallet(transaction.type);

  // Vklad a výběr se upravují na stránce Spoření, tady jdou jen smazat.
  const isSavingsMovement = transaction.categoryId === null;

  return (
    <li
      className="
        group relative
        bg-surface
        transition-colors
        hover:bg-surface-hover
      "
    >
      {/* Quick actions */}
      <div
        className="
          absolute right-4 top-1/2 z-10
          flex -translate-y-1/2
          items-center gap-1
          rounded-3xl
          bg-surface
          p-1
          opacity-0
          transition-opacity
          group-hover:opacity-100
          group-focus-within:opacity-100
        "
      >
        {!isSavingsMovement && (
          <button
            type="button"
            onClick={onEdit}
            className="
            flex size-9
            items-center justify-center
            rounded-3xl
            text-foreground-muted
            transition-colors
            hover:bg-primary-subtle
            hover:text-primary
          "
            aria-label={`Upravit transakci ${transaction.title}`}
          >
            <Edit2 size={16} />
          </button>
        )}

        <button
          type="button"
          onClick={onDelete}
          className="
            flex size-9
            items-center justify-center
            rounded-3xl
            text-foreground-muted
            transition-colors
            hover:bg-danger-subtle
            hover:text-danger
          "
          aria-label={`Smazat transakci ${transaction.title}`}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div
        className="
          grid min-h-20
          grid-cols-[auto_minmax(0,1fr)_auto]
          items-center gap-4
          px-4 py-4
          transition-[padding]
          group-hover:pr-28
          group-focus-within:pr-28
          md:px-6
        "
      >
        <TransactionIcon
          icon={transaction.icon}
          color={transaction.categoryColor}
          size={40}
        />

        <div className="min-w-0">
          <p className="truncate text-base font-extrabold text-foreground">
            {transaction.title}
          </p>

          <p className="mt-0.5 truncate text-sm font-semibold text-foreground-muted">
            {transaction.category}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p
            className={cn(
              "whitespace-nowrap",
              "text-base font-black",
              "md:text-lg",

              isIncome ? "text-success" : "text-foreground",
            )}
          >
            {/* Výdaj má běžnou barvu, od příjmu ho odliší znaménko. */}
            {isIncome ? "+ " : "− "}

            {formatCurrency(Math.abs(transaction.amount))}
          </p>
        </div>
      </div>
    </li>
  );
}
