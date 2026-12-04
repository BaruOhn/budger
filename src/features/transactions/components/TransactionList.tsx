"use client";

import type { ReactNode } from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import TransactionListItem from "./TransactionListItem";

import { TransactionGroup, TransactionItem } from "../types";

import { addsToWallet } from "@/lib/transaction-type";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";

function getGroupTotal(transactions: TransactionItem[]): number {
  /*
   * Přesný součet – částky se zobrazují s haléři (rozhodnutí 22), dřívější
   * zaokrouhlení každé transakce na koruny dávalo např. 120 + 80,50 = 201.
   * Výsledek se zaokrouhlí na haléře kvůli chybě desetinných čísel.
   */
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
  onDelete,
  emptyState,
}: {
  groups: TransactionGroup[];
  onEdit: (transaction: TransactionItem) => void;
  onDelete: (id: string) => void;
  emptyState?: ReactNode;
}) {
  if (groups.length === 0 && emptyState) {
    return emptyState;
  }

  if (groups.length === 0) {
    return (
      <BudgerEmptyState
        title="Žádné transakce"
        description="Zaznamenej svou první transakci a získej dokonalý přehled o svých financích."
      />
    );
  }

  return (
    <section className="space-y-6 pb-16">
      {groups.map((group) => {
        const total = getGroupTotal(group.items);

        return (
          <section key={group.id}>
            <div
              className="
                flex items-center
                justify-between gap-4
                px-4 py-3
                md:px-6
              "
            >
              <h2 className="text-sm font-extrabold text-foreground-muted">
                {group.dateLabel}
              </h2>

              {/*
               * Součet jen u dvou a více transakcí – u jediné by opakoval
               * její částku (rozhodnuto 4. 12. 2026).
               */}
              {group.items.length > 1 && (
                <span
                  className={`
                  whitespace-nowrap
                  text-sm font-extrabold
                  ${
                    // Záporný součet dne není problém (rozhodnutí 19).
                    total > 0
                      ? "text-success"
                      : total < 0
                        ? "text-foreground"
                        : "text-foreground-muted"
                  }
                `}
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
                rounded-l-3xl
                bg-surface
              "
            >
              {group.items.map((transaction) => (
                <TransactionListItem
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={() => onEdit(transaction)}
                  onDelete={() => onDelete(transaction.id)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
