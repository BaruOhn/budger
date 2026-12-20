"use client";

import { Plus } from "lucide-react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";

import { getTransactionActions } from "../constants";
import type { AddTransactionFormOptions } from "../types";

import { useAddTransactionModal } from "./use-add-transaction-modal";

/**
 * Tlačítko „Přidat transakci“ v řádku nadpisu (Přehled, Transakce)
 * s formulářem nové transakce. Na mobilu plovoucí „+“, které nabídne
 * i nahrání výpisu. Otevírání okna je ve `useAddTransactionModal`.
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
