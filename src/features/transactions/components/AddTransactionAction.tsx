"use client";

import { useState } from "react";

import { Plus } from "lucide-react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";

import { getTransactionActions } from "../constants";
import type { AddTransactionFormOptions } from "../types";

import AddTransactionModal from "./AddTransactionModal";

/**
 * Tlačítko „Přidat transakci“ v řádku nadpisu (Přehled, Transakce)
 * s formulářem nové transakce. Na mobilu plovoucí „+“, které nabídne
 * i nahrání výpisu.
 */
export default function AddTransactionAction({
  walletId,
  formOptions,
}: {
  walletId: string;
  formOptions: AddTransactionFormOptions;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <PageActionButton icon={Plus} onClick={() => setIsModalOpen(true)}>
        Přidat transakci
      </PageActionButton>

      <FloatingActionButton
        actions={getTransactionActions(walletId)}
        onAction={(id) => id === "manual" && setIsModalOpen(true)}
      />

      {isModalOpen && (
        <AddTransactionModal
          key="new-transaction"
          isOpen
          onClose={() => setIsModalOpen(false)}
          options={formOptions}
          walletId={walletId}
        />
      )}
    </>
  );
}
