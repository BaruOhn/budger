"use client";

import {
  useState,
} from "react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";

import AddTransactionModal from "./AddTransactionModal";
import TransactionList from "./TransactionList";

import {
  TRANSACTION_ACTIONS,
} from "@/features/transactions/constants";

import {
  AddTransactionFormOptions,
  TransactionGroup,
  TransactionItem,
} from "@/features/transactions/types";

import {
  deleteTransaction,
} from "../actions";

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
  const [
    isModalOpen,
    setIsModalOpen,
  ] = useState(false);

  const [
    transactionToEdit,
    setTransactionToEdit,
  ] =
    useState<
      TransactionItem | null
    >(null);

  const handleFabAction = (
    actionId: string,
  ) => {
    if (
      actionId === "manual"
    ) {
      setTransactionToEdit(null);
      setIsModalOpen(true);
    }
  };

  const handleEdit = (
    transaction: TransactionItem,
  ) => {
    setTransactionToEdit(
      transaction,
    );

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setTransactionToEdit(null);
  };

  const handleDelete = async (
    transactionId: string,
  ) => {
    const confirmed = confirm(
      "Opravdu chcete tuto transakci smazat?",
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteTransaction(
        walletId,
        transactionId,
      );
    } catch {
      alert(
        "Při mazání došlo k chybě.",
      );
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
        actions={
          TRANSACTION_ACTIONS
        }
        onAction={
          handleFabAction
        }
      />

      <AddTransactionModal
        isOpen={isModalOpen}
        onClose={closeModal}
        options={formOptions}
        walletId={walletId}
        transactionToEdit={
          transactionToEdit
        }
      />
    </>
  );
}