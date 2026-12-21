"use client";

import { useState, useTransition } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";

import { loadAddTransactionFormOptions } from "../actions";
import type { AddTransactionFormOptions } from "../types";
import AddTransactionModal from "./AddTransactionModal";

/**
 * Vrátí funkci pro otevření okna nové transakce a samotné okno, které
 * je potřeba vykreslit vedle tlačítka.
 *
 * Stránka Transakce má možnosti formuláře načtené kvůli úpravám a předá
 * je v `formOptions`, aby okno vždy ukázalo aktuální kategorie. Přehled
 * je nepotřebuje, proto je načteme až při prvním otevření.
 */
export function useAddTransactionModal(
  walletId: string,
  formOptions?: AddTransactionFormOptions,
) {
  const dialog = useDialog();
  const [loadedOptions, setLoadedOptions] =
    useState<AddTransactionFormOptions | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, startTransition] = useTransition();
  const options = formOptions ?? loadedOptions;

  const open = () => {
    if (options) {
      setIsModalOpen(true);
      return;
    }

    startTransition(async () => {
      let error: string;

      try {
        const result = await loadAddTransactionFormOptions(walletId);

        if (result.ok) {
          setLoadedOptions(result.data);
          setIsModalOpen(true);
          return;
        }

        error = result.error;
      } catch {
        error = CONNECTION_ERROR_MESSAGE;
      }

      await dialog.alert({
        title: "Formulář se nepodařilo otevřít",
        description: error,
      });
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
