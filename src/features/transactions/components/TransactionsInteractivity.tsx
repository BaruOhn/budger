"use client";

import { useState } from "react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";

import AddTransactionModal from "./AddTransactionModal";
import TransactionList from "./TransactionList";

import { getTransactionActions } from "@/features/transactions/constants";

import { useDialog } from "@/components/modals/DialogProvider";

import {
  AddTransactionFormOptions,
  TransactionGroup,
  TransactionItem,
} from "@/features/transactions/types";

import { deleteTransaction } from "../actions";

interface Props {
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
  walletId: string;
}

export default function TransactionsInteractivity({
  groups,
  formOptions,
  walletId,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [transactionToEdit, setTransactionToEdit] =
    useState<TransactionItem | null>(null);

  const transactionActions = getTransactionActions(walletId);

  const handleFabAction = (actionId: string) => {
    if (actionId === "manual") {
      setTransactionToEdit(null);
      setIsModalOpen(true);
    }
  };

  const handleEdit = (transaction: TransactionItem) => {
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

    try {
      await deleteTransaction(walletId, transactionId);
    } catch (error) {
      console.error("Chyba při mazání transakce:", error);

      await dialog.alert({
        title: "Transakci se nepodařilo smazat",
        description:
          error instanceof Error && error.message
            ? error.message
            : "Při mazání došlo k neočekávané chybě.",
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
