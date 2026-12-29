"use client";

import type { ReactNode } from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { walletAmountTone } from "@/lib/transaction-type";

import type { TransactionGroup, TransactionItem } from "../types";
import MovementGroup from "./MovementGroup";
import MovementRow from "./MovementRow";

/**
 * Vykreslí transakce po dnech od nejnovějšího. Částka je z pohledu
 * peněženky, vklad do spoření tedy volné peníze ubírá.
 */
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
      {groups.map((group) => (
        <MovementGroup
          key={group.id}
          title={group.dateLabel}
          amounts={group.items.map((transaction) => transaction.amount)}
        >
          {group.items.map((transaction) => (
            <MovementRow
              key={transaction.id}
              icon={transaction.icon}
              color={transaction.categoryColor}
              author={transaction.author}
              title={transaction.title}
              subtitle={transaction.category}
              tags={transaction.tags}
              amount={transaction.amount}
              tone={walletAmountTone(transaction.type)}
              editLabel={`Upravit transakci ${transaction.title}`}
              onEdit={() => onEdit(transaction)}
            />
          ))}
        </MovementGroup>
      ))}
    </section>
  );
}
