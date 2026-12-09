"use client";

import { useState, type ReactNode } from "react";

import AddTransactionModal from "./AddTransactionModal";
import TransactionList from "./TransactionList";

import { useDialog } from "@/components/modals/DialogProvider";
import { useOpenFromUrl } from "@/components/ui/useOpenFromUrl";
import ContributionModal from "@/features/savings/components/ContributionModal";

import {
  AddTransactionFormOptions,
  CategorizedTransactionItem,
  SavingsMovementItem,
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

  // Vklad nebo výběr ze spoření – upravuje se v okně pohybu spoření.
  const [movementToEdit, setMovementToEdit] =
    useState<SavingsMovementItem | null>(null);

  const dialog = useDialog();

  // Klik na řádek (rozhodnutí 27): úprava transakce, nebo pohybu spoření.
  const handleEdit = (transaction: TransactionItem) => {
    if (transaction.categoryId === null) {
      /*
       * Pohyb smazaného cíle (SAV-3) jen vysvětlíme: úprava by změnila
       * zůstatek cíle, který už nikde není vidět.
       */
      if (transaction.savingsGoalDeleted) {
        void dialog.alert({
          title:
            transaction.type === "deposit"
              ? "Vklad smazaného cíle"
              : "Výběr ze smazaného cíle",
          description: `Cíl „${transaction.savingsGoalName}“ byl smazán. Jeho vklady a výběry zůstávají v historii, aby seděly minulé měsíce i zůstatek peněženky, ale upravit ani smazat je nejde.`,
          confirmLabel: "Rozumím",
        });

        return;
      }

      setMovementToEdit(transaction);

      return;
    }

    setTransactionToEdit(transaction);

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setTransactionToEdit(null);
  };

  // Odkaz z karty novinek (?upravit=…) rovnou otevře úpravu záznamu.
  useOpenFromUrl(
    groups.flatMap((group) => group.items),
    handleEdit,
  );

  // Vrací, zda se smazalo – okno úpravy se pak zavře.
  const handleDelete = async (transactionId: string): Promise<boolean> => {
    const confirmed = await dialog.confirm({
      title: "Smazat transakci?",
      description:
        "Transakce bude trvale odstraněna. Tuto akci nelze vrátit zpět.",
      tone: "danger",
      confirmLabel: "Trvale smazat transakci",
      cancelLabel: "Ponechat transakci",
    });

    if (!confirmed) {
      return false;
    }

    const result = await deleteTransaction(walletId, transactionId);

    if (!result.ok) {
      await dialog.alert({
        title: "Transakci se nepodařilo smazat",
        description: result.error,
        tone: "danger",
        confirmLabel: "Zavřít",
      });

      return false;
    }

    return true;
  };

  return (
    <>
      <TransactionList
        groups={groups}
        onEdit={handleEdit}
        emptyState={emptyState}
      />

      {isModalOpen && (
        <AddTransactionModal
          key={transactionToEdit?.id ?? "new-transaction"}
          isOpen
          onClose={closeModal}
          options={formOptions}
          walletId={walletId}
          transactionToEdit={transactionToEdit}
          onDelete={
            transactionToEdit
              ? async () => {
                  if (await handleDelete(transactionToEdit.id)) {
                    closeModal();
                  }
                }
              : undefined
          }
        />
      )}

      {movementToEdit && (
        <ContributionModal
          key={movementToEdit.id}
          isOpen
          onClose={() => setMovementToEdit(null)}
          walletId={walletId}
          movementType={movementToEdit.type}
          contributionToEdit={{
            id: movementToEdit.id,
            type: movementToEdit.type,
            amount: Math.abs(movementToEdit.rawAmount),
            rawDate: movementToEdit.date,
            dateLabel: "",
            author: movementToEdit.author,
          }}
          onDelete={async () => {
            if (await handleDelete(movementToEdit.id)) {
              setMovementToEdit(null);
            }
          }}
        />
      )}
    </>
  );
}
