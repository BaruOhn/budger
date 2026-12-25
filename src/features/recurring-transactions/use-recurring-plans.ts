"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useDialog } from "@/components/modals/DialogProvider";
import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";
import { useOpenFromUrl } from "@/components/ui/use-open-from-url";

import {
  deleteRecurringTransaction,
  pauseRecurringTransaction,
  resumeRecurringTransaction,
} from "./actions";
import type { RecurringPlanAction } from "./types";

const PLAN_ACTIONS = {
  pause: pauseRecurringTransaction,
  resume: resumeRecurringTransaction,
  delete: deleteRecurringTransaction,
} satisfies Record<RecurringPlanAction, unknown>;

interface UseRecurringPlansOptions<TItem> {
  walletId: string;
  items: readonly TItem[];

  // Potvrzení před akcí; `null` provede akci hned.
  getConfirmation: (
    item: TItem,
    action: RecurringPlanAction,
  ) => ConfirmDialogOptions | null;
  errorTitles: Record<RecurringPlanAction, string>;
}

/**
 * Vrátí stav okna pravidelné platby nebo vkladu a vlastnosti, které okno
 * potřebuje: zavření a akce Pozastavit, Obnovit a Smazat.
 *
 * Odkaz z karty novinek (`?upravit=…`) rovnou otevře úpravu plánu.
 */
export function useRecurringPlans<TItem extends { id: string }>({
  walletId,
  items,
  getConfirmation,
  errorTitles,
}: UseRecurringPlansOptions<TItem>) {
  const router = useRouter();
  const dialog = useDialog();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalItem, setModalItem] = useState<TItem | null>(null);
  const [isActionPending, setIsActionPending] = useState(false);

  const openAdd = () => {
    setModalItem(null);
    setIsModalOpen(true);
  };

  const openEdit = (item: TItem) => {
    setModalItem(item);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalItem(null);
  };

  useOpenFromUrl(items, openEdit);

  // Akce z hlavičky okna úpravy, po provedení okno zavřeme.
  const runAction = async (action: RecurringPlanAction) => {
    // Opakované kliknutí by spustilo několik souběžných změn.
    if (!modalItem || isActionPending) {
      return;
    }

    const confirmation = getConfirmation(modalItem, action);

    if (confirmation && !(await dialog.confirm(confirmation))) {
      return;
    }

    setIsActionPending(true);

    const result = await PLAN_ACTIONS[action](walletId, modalItem.id);

    setIsActionPending(false);

    if (!result.ok) {
      await dialog.alert({
        title: errorTitles[action],
        description: result.error,
        confirmLabel: "Zavřít",
      });

      return;
    }

    closeModal();
    router.refresh();
  };

  return {
    isModalOpen,
    openAdd,
    openEdit,
    modalProps: {
      isOpen: true,
      item: modalItem,
      onClose: closeModal,
      onPause: () => runAction("pause"),
      onResume: () => runAction("resume"),
      onDelete: () => runAction("delete"),
      actionPending: isActionPending,
    },
  };
}
