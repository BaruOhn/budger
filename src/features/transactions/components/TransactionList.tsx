"use client";

import TransactionListItem from "./TransactionListItem";
import { TransactionGroup, TransactionItem } from "../types";
import { Receipt } from "lucide-react";

export default function TransactionList({
  groups,
  onEdit,
  onDelete
}: {
  groups: TransactionGroup[];
  onEdit: (t: TransactionItem) => void;
  onDelete: (id: string) => void;
}) {
  
  // PRÁZDNÝ STAV
  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[40px] border-2 border-dashed border-border/60 bg-surface/30 p-16 text-center mt-4">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-accent">
          <Receipt size={40} />
        </div>
        <h2 className="text-2xl font-black text-foreground">Žádné transakce</h2>
        <p className="mt-2 max-w-xs font-medium text-foreground-muted">
          Zaznamenejte svou první transakci a získejte dokonalý přehled o svých financích.
        </p>
      </div>
    );
  }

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
                onEdit={() => onEdit(transaction)}
                onDelete={() => onDelete(transaction.id)}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}