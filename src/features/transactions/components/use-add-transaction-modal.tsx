"use client";

import { useState } from "react";

import { useServerAction } from "@/components/ui/use-server-action";

import { loadAddTransactionFormOptions } from "../actions";
import type { AddTransactionFormOptions } from "../types";
import AddTransactionModal from "./AddTransactionModal";

/**
 * Vrátí funkci pro otevření okna nové transakce a samotné okno, které
 * volající vykreslí vedle tlačítka.
 *
 * Stránka Transakce má možnosti formuláře načtené kvůli úpravám a předá
 * je v `formOptions`, aby okno vždy ukázalo aktuální kategorie. Přehled
 * je nepotřebuje, proto je načteme až při prvním otevření.
 */
export function useAddTransactionModal(
  walletId: string,
  formOptions?: AddTransactionFormOptions,
) {
  const [loadedOptions, setLoadedOptions] =
    useState<AddTransactionFormOptions | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { run, isPending: isLoading } = useServerAction();
  const options = formOptions ?? loadedOptions;

  const open = () => {
    if (options) {
      setIsModalOpen(true);
      return;
    }

    void run(() => loadAddTransactionFormOptions(walletId), {
      errorTitle: "Formulář se nepodařilo otevřít",
      onSuccess: (loaded) => {
        setLoadedOptions(loaded);
        setIsModalOpen(true);
      },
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
