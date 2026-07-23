"use client";

import React, { useState } from "react";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import AddTransactionModal from "@/features/transactions/components/AddTransactionModal";
import { TRANSACTION_ACTIONS } from "@/features/transactions/constants";
import { AddTransactionFormOptions } from "@/features/transactions/types";

export function DashboardInteractivity({
  walletId,
  formOptions,
}: {
  walletId: string;
  formOptions: AddTransactionFormOptions;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <FloatingActionButton
        actions={TRANSACTION_ACTIONS}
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
