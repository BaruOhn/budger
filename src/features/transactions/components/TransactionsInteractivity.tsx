"use client";

import { useState, type ReactNode } from "react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";

import AddTransactionModal from "./AddTransactionModal";
import TransactionList from "./TransactionList";

import { getTransactionActions } from "@/features/transactions/constants";

import { useDialog } from "@/components/modals/DialogProvider";

import {
  AddTransactionFormOptions,
  CategorizedTransactionItem,
  TransactionGroup,
  TransactionItem,
} from "@/features/transactions/types";

import { deleteTransaction } from "../actions";

interface Props {
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
  walletId: string;

  // Náhrada výchozího prázdného stavu (např. když nic neodpovídá filtru).
  emptyState?: ReactNode;
}

export default function TransactionsInteractivity({
  groups,
  formOptions,
  walletId,
  emptyState,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [transactionToEdit, setTransactionToEdit] =
    useState<CategorizedTransactionItem | null>(null);

  const transactionActions = getTransactionActions(walletId);

  const handleFabAction = (actionId: string) => {
    if (actionId === "manual") {
      setTransactionToEdit(null);
      setIsModalOpen(true);
    }
  };

  const handleEdit = (transaction: TransactionItem) => {
    // Vklad a výběr se upravují na stránce Spoření (tlačítko u nich chybí).
    if (transaction.categoryId === null) {
      return;
    }

    setTransactionToEdit(transaction);

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setTransactionToEdit(null);
  };

  const dialog = useDialog();

  const handleDelete = async (transactionId: string) => {
    const confirmed = await dialog.confirm({
      title: "Smazat transakci?",
      description:
        "Transakce bude trvale odstraněna. Tuto akci nelze vrátit zpět.",
      tone: "danger",
      confirmLabel: "Trvale smazat transakci",
      cancelLabel: "Ponechat transakci",
    });

    if (!confirmed) {
      return;
    }

    const result = await deleteTransaction(walletId, transactionId);

    if (!result.ok) {
      await dialog.alert({
        title: "Transakci se nepodařilo smazat",
        description: result.error,
        tone: "danger",
        confirmLabel: "Zavřít",
      });
    }
  };

  return (
    <>
      <TransactionList
        groups={groups}
        onEdit={handleEdit}
        onDelete={handleDelete}
        emptyState={emptyState}
      />

      <FloatingActionButton
        actions={transactionActions}
        onAction={handleFabAction}
      />

      {isModalOpen && (
        <AddTransactionModal
          key={transactionToEdit?.id ?? "new-transaction"}
          isOpen
          onClose={closeModal}
          options={formOptions}
          walletId={walletId}
          transactionToEdit={transactionToEdit}
        />
      )}
    </>
  );
}
