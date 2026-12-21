"use client";

import { Plus } from "lucide-react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";

import { getTransactionActions } from "../constants";
import type { AddTransactionFormOptions } from "../types";
import { useAddTransactionModal } from "./use-add-transaction-modal";

/**
 * Vykreslí tlačítko Přidat transakci do řádku nadpisu s oknem nové
 * transakce. Na mobilu místo něj plovoucí „+“, které nabídne i nahrání
 * výpisu.
 */
export default function AddTransactionAction({
  walletId,
  formOptions,
}: {
  walletId: string;
  formOptions?: AddTransactionFormOptions;
}) {
  const { open, isLoading, modal } = useAddTransactionModal(
    walletId,
    formOptions,
  );

  return (
    <>
      <PageActionButton
        icon={Plus}
        onClick={open}
        disabled={isLoading}
        aria-busy={isLoading}
      >
        {isLoading ? "Načítám…" : "Přidat transakci"}
      </PageActionButton>

      <FloatingActionButton
        actions={getTransactionActions(walletId)}
        onAction={(id) => id === "manual" && open()}
      />

      {modal}
    </>
  );
}
