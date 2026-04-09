"use client";

import React from "react";
import FloatingActionButton from "@/components/shared/buttons/FloatingActionButton";
import TransactionList from "@/components/transactions/TransactionList";
import TransactionSummary from "@/components/transactions/TransactionSummary";
import AddTransactionModal from "@/components/transactions/AddTransactionModal";
import { transactionFloatingActions } from "@/constants/floatingActions";
import { TransactionsPageData } from "@/types/transactions";

export default function TransactionsPage({
  data,
}: {
  data: TransactionsPageData;
}) {
  const [isAddTransactionOpen, setIsAddTransactionOpen] = React.useState(false);

  const handleFabAction = (actionId: string) => {
    if (actionId === "manual-transaction") {
      setIsAddTransactionOpen(true);
    }
  };

  return (
    <div className="relative">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
        <TransactionSummary data={data.summary} />
        <TransactionList groups={data.groups} />
      </div>

      <FloatingActionButton
        actions={transactionFloatingActions}
        onAction={handleFabAction}
      />

      <AddTransactionModal
        isOpen={isAddTransactionOpen}
        onClose={() => setIsAddTransactionOpen(false)}
        options={data.formOptions}
      />
    </div>
  );
}