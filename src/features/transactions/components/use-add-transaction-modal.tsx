"use client";

import { useState, useTransition } from "react";

import { useDialog } from "@/components/modals/DialogProvider";

import { loadAddTransactionFormOptions } from "../actions";
import type { AddTransactionFormOptions } from "../types";

import AddTransactionModal from "./AddTransactionModal";

/**
 * Okno nové transakce pro libovolné tlačítko – „Přidat transakci“
 * v hlavičce i krok na kartě První kroky (UX2-6).
 *
 * Transakce mají možnosti formuláře načtené kvůli úpravám. Přehled
 * je nepotřebuje, proto se načtou až při prvním otevření (BE-P5).
 * `modal` je potřeba vykreslit vedle tlačítka.
 */
export function useAddTransactionModal(
  walletId: string,
  formOptions?: AddTransactionFormOptions,
) {
  const dialog = useDialog();

  const [options, setOptions] = useState(formOptions ?? null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isLoading, startTransition] = useTransition();

  const open = () => {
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

  const modal =
    isModalOpen && options ? (
      <AddTransactionModal
        key="new-transaction"
        isOpen
        onClose={() => setIsModalOpen(false)}
        options={options}
        walletId={walletId}
      />
    ) : null;

  return { open, isLoading, modal };
}
