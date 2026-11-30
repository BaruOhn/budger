"use client";

import { useState, useTransition } from "react";

import { Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";

import { loadAddTransactionFormOptions } from "../actions";
import { getTransactionActions } from "../constants";
import type { AddTransactionFormOptions } from "../types";

import AddTransactionModal from "./AddTransactionModal";

/**
 * Tlačítko „Přidat transakci“ v řádku nadpisu (Přehled, Transakce)
 * s formulářem nové transakce. Na mobilu plovoucí „+“, které nabídne
 * i nahrání výpisu.
 *
 * Transakce mají možnosti formuláře načtené kvůli úpravám. Přehled
 * je nepotřebuje, proto se načtou až při prvním otevření (BE-P5).
 */
export default function AddTransactionAction({
  walletId,
  formOptions,
}: {
  walletId: string;
  formOptions?: AddTransactionFormOptions;
}) {
  const dialog = useDialog();

  const [options, setOptions] = useState(formOptions ?? null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isLoading, startTransition] = useTransition();

  const openModal = () => {
    if (options) {
      setIsModalOpen(true);

      return;
    }

    startTransition(async () => {
      const result = await loadAddTransactionFormOptions(walletId);

      if (!result.ok) {
        await dialog.alert({
          title: "Formulář se nepodařilo otevřít",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      setOptions(result.data);
      setIsModalOpen(true);
    });
  };

  return (
    <>
      <PageActionButton
        icon={Plus}
        onClick={openModal}
        disabled={isLoading}
        aria-busy={isLoading}
      >
        {isLoading ? "Načítám…" : "Přidat transakci"}
      </PageActionButton>

      <FloatingActionButton
        actions={getTransactionActions(walletId)}
        onAction={(id) => id === "manual" && openModal()}
      />

      {isModalOpen && options && (
        <AddTransactionModal
          key="new-transaction"
          isOpen
          onClose={() => setIsModalOpen(false)}
          options={options}
          walletId={walletId}
        />
      )}
    </>
  );
}
