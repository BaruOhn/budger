"use client";

import React, { useState } from "react";
import FloatingActionButton from "@/components/ui/FloatingActionButton"; 
import TransactionList from "@/features/transactions/components/TransactionList";
import TransactionSummary from "@/features/transactions/components/TransactionSummary";
import AddTransactionModal from "@/features/transactions/components/AddTransactionModal"; 
import { TRANSACTION_ACTIONS } from "@/features/transactions/constants";
import { transactionsPageData as data } from "@/features/transactions/data";

export default function TransactionsPage() {
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);

  const handleFabAction = (actionId: string) => {
    if (actionId === "manual") {
      setIsAddTransactionOpen(true);
    }
  };

  return (
    <div className="relative">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <TransactionSummary data={data.summary} />
        <TransactionList groups={data.groups} />
      </div>

      <FloatingActionButton
        actions={TRANSACTION_ACTIONS}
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