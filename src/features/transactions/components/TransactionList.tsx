"use client";

import type { ReactNode } from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { TEXT } from "@/components/ui/typography";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import { addsToWallet } from "@/lib/transaction-type";
import { cn } from "@/lib/utils";

import type { TransactionGroup, TransactionItem } from "../types";
import TransactionListItem from "./TransactionListItem";

function getGroupTotal(transactions: TransactionItem[]): number {
  // Součet zaokrouhlíme na haléře kvůli chybě desetinných čísel.
  return roundMoneyAmount(
    transactions.reduce((total, transaction) => {
      const amount = Math.abs(transaction.amount);

      // Vklad do spoření ubírá volné peníze stejně jako výdaj, výběr je vrací.
      return total + (addsToWallet(transaction.type) ? amount : -amount);
    }, 0),
  );
}

export default function TransactionList({
  groups,
  onEdit,
  emptyState,
}: {
  groups: TransactionGroup[];
  onEdit: (transaction: TransactionItem) => void;
  emptyState?: ReactNode;
}) {
  if (groups.length === 0 && emptyState) {
    return emptyState;
  }

  if (groups.length === 0) {
    return (
      <BudgerEmptyState
        title="Žádné transakce"
        description="Zaznamenej svou první transakci a získej přehled o svých financích."
      />
    );
  }

  return (
    <section className="space-y-6">
      {groups.map((group) => {
        const total = getGroupTotal(group.items);

        return (
          <section key={group.id}>
            <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
              <h2 className={cn(TEXT.strong, "text-foreground-muted")}>
                {group.dateLabel}
              </h2>

              {/* U jediné transakce by součet jen opakoval její částku. */}
              {group.items.length > 1 && (
                <span
                  className={cn(
                    TEXT.strong,
                    "whitespace-nowrap",
                    // Záporný součet dne není problém, proto ne červeně.
                    total > 0
                      ? "text-success"
                      : total < 0
                        ? "text-foreground"
                        : "text-foreground-muted",
                  )}
                >
                  {/* Znaménko jako u transakcí: „+ 1 000 Kč“, „− 500 Kč“. */}
                  {total > 0 ? "+ " : total < 0 ? "− " : ""}
                  {formatCurrency(Math.abs(total))}
                </span>
              )}
            </div>

            <ul
              className="
                divide-y divide-border
                overflow-hidden
                rounded-bleed
                bg-surface
              "
            >
              {group.items.map((transaction) => (
                <TransactionListItem
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={() => onEdit(transaction)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
