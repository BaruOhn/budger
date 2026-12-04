"use client";

import type { ReactNode } from "react";

import Image from "next/image";

import TransactionListItem from "./TransactionListItem";

import { TransactionGroup, TransactionItem } from "../types";

import { addsToWallet } from "@/lib/transaction-type";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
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
      <div
        className={`flex flex-col items-center justify-center text-center ${PAGE_GUTTER_RIGHT}`}
      >
        <div
          className="
            relative mb-6
            flex size-80
            items-center justify-center
            sm:size-96
            md:size-112
          "
        >
          {/* Background blob */}
          <div
            aria-hidden="true"
            className="
              pointer-events-none
              absolute
              left-1/2 top-1/2
              h-[88%] w-[96%]
              -translate-x-1/2
              -translate-y-1/2
              rotate-[-4deg]
              rounded-[45%_55%_48%_52%/55%_44%_56%_45%]
              bg-secondary-subtle
            "
          />

          {/* Mascot */}
          <Image
            src="/images/budger_sad.png"
            alt="Budger"
            width={600}
            height={600}
            priority
            className="
              relative z-10
              h-auto w-[78%]
              object-contain
              drop-shadow-xl
            "
          />
        </div>

        <h2 className="text-2xl font-black text-foreground">Žádné transakce</h2>

        <p className="mt-2 max-w-sm font-medium leading-relaxed text-foreground-muted">
          Zaznamenej svou první transakci a získej dokonalý přehled o svých
          financích.
        </p>
      </div>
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
