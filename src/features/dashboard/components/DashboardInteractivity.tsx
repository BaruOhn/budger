"use client";

import React, { useState } from "react";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import AddTransactionModal from "@/features/transactions/components/AddTransactionModal";
import { getTransactionActions } from "@/features/transactions/constants";
import { AddTransactionFormOptions } from "@/features/transactions/types";

export function DashboardInteractivity({
  walletId,
  formOptions,
}: {
  walletId: string;
  formOptions: AddTransactionFormOptions;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const transactionActions = getTransactionActions(walletId);

  return (
    <>
      <FloatingActionButton
        actions={transactionActions}
        onAction={(id) => id === "manual" && setIsModalOpen(true)}
      />

      {isModalOpen && (
        <AddTransactionModal
          key="dashboard-new-transaction"
          isOpen
          onClose={() => setIsModalOpen(false)}
          options={formOptions}
          walletId={walletId}
        />
      )}
    </>
  );
}
