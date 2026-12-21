"use client";

import { useState, type ReactNode } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import { useOpenFromUrl } from "@/components/ui/use-open-from-url";
import ContributionModal from "@/features/savings/components/ContributionModal";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";

import { deleteTransaction } from "../actions";
import type {
  AddTransactionFormOptions,
  CategorizedTransactionItem,
  SavingsMovementItem,
  TransactionGroup,
  TransactionItem,
} from "../types";
import AddTransactionModal from "./AddTransactionModal";
import TransactionList from "./TransactionList";

/**
 * Vykreslí seznam transakcí, ve kterém klik na řádek otevře úpravu.
 *
 * Příjem a výdaj se upravují v okně transakce, vklad a výběr v okně
 * pohybu spoření, protože mění zůstatek cíle.
 */
export default function EditableTransactionList({
  groups,
  formOptions,
  walletId,
  emptyState,
}: {
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
  walletId: string;
  // Náhrada výchozího prázdného stavu, např. když nic neodpovídá filtru.
  emptyState?: ReactNode;
}) {
  const dialog = useDialog();
  const [transactionToEdit, setTransactionToEdit] =
    useState<CategorizedTransactionItem | null>(null);
  const [movementToEdit, setMovementToEdit] =
    useState<SavingsMovementItem | null>(null);

  const handleEdit = (transaction: TransactionItem) => {
    if (transaction.categoryId !== null) {
      setTransactionToEdit(transaction);
      return;
    }

    // Úprava by změnila zůstatek cíle, který už nikde není vidět.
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
  };

  // Odkaz z karty novinek (`?upravit=…`) rovnou otevře úpravu záznamu.
  useOpenFromUrl(
    groups.flatMap((group) => group.items),
    handleEdit,
  );

  // Vrátí, zda se transakce smazala; okno úpravy se pak zavře.
  const confirmDelete = async (transactionId: string): Promise<boolean> => {
    const confirmed = await dialog.confirm({
      title: "Smazat transakci?",
      description: "Po smazání už ji nepůjde obnovit.",
      tone: "danger",
      confirmLabel: "Smazat transakci",
      cancelLabel: "Ponechat transakci",
    });

    if (!confirmed) {
      return false;
    }

    let error: string;

    try {
      const result = await deleteTransaction(walletId, transactionId);

      if (result.ok) {
        return true;
      }

      error = result.error;
    } catch {
      error = CONNECTION_ERROR_MESSAGE;
    }

    await dialog.alert({
      title: "Transakci se nepodařilo smazat",
      description: error,
      confirmLabel: "Zavřít",
    });

    return false;
  };

  return (
    <>
      <TransactionList
        groups={groups}
        onEdit={handleEdit}
        emptyState={emptyState}
      />

      {transactionToEdit && (
        <AddTransactionModal
          key={transactionToEdit.id}
          isOpen
          onClose={() => setTransactionToEdit(null)}
          options={formOptions}
          walletId={walletId}
          transactionToEdit={transactionToEdit}
          onDelete={async () => {
            if (await confirmDelete(transactionToEdit.id)) {
              setTransactionToEdit(null);
            }
          }}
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
            if (await confirmDelete(movementToEdit.id)) {
              setMovementToEdit(null);
            }
          }}
        />
      )}
    </>
  );
}
