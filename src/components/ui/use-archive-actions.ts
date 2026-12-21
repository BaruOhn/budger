"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useDialog } from "@/components/modals/DialogProvider";
import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";
import type { ActionResult } from "@/lib/action-result";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";

interface ArchivableItem {
  id: string;
}

interface ArchiveActionsOptions<T extends ArchivableItem> {
  // Smaže nepoužitou položku, nebo archivuje používanou.
  remove: (item: T) => Promise<ActionResult<unknown>>;
  restore: (item: T) => Promise<ActionResult<unknown>>;
  confirmRemove: (item: T) => ConfirmDialogOptions;
  confirmRestore: (item: T) => ConfirmDialogOptions;
  removeErrorTitle: string;
  restoreErrorTitle: string;
  canRemove?: (item: T) => Promise<boolean>;
}

/**
 * Vrátí funkce pro smazání (archivaci) a obnovení položky s potvrzením,
 * chybovou hláškou a obnovením stránky.
 *
 * Sdílí je Kategorie a Štítky, aby se chovaly stejně. Dokud jedna akce
 * běží, druhou nespustíme, aby se požadavky na server nepřekřížily.
 */
export function useArchiveActions<T extends ArchivableItem>({
  remove,
  restore,
  confirmRemove,
  confirmRestore,
  removeErrorTitle,
  restoreErrorTitle,
  canRemove,
}: ArchiveActionsOptions<T>) {
  const router = useRouter();
  const dialog = useDialog();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const run = async (
    item: T,
    confirm: ConfirmDialogOptions,
    action: (item: T) => Promise<ActionResult<unknown>>,
    errorTitle: string,
  ): Promise<boolean> => {
    if (pendingId || !(await dialog.confirm(confirm))) {
      return false;
    }

    setPendingId(item.id);

    let result: ActionResult<unknown>;

    try {
      result = await action(item);
    } catch {
      result = { ok: false, error: CONNECTION_ERROR_MESSAGE };
    } finally {
      setPendingId(null);
    }

    if (!result.ok) {
      await dialog.alert({
        title: errorTitle,
        description: result.error,
        confirmLabel: "Zavřít",
      });
      return false;
    }

    router.refresh();
    return true;
  };

  return {
    pendingId,

    // Vrátí, zda se položka smazala nebo archivovala; okno úpravy se pak zavře.
    remove: async (item: T): Promise<boolean> => {
      if (pendingId || (canRemove && !(await canRemove(item)))) {
        return false;
      }

      return run(item, confirmRemove(item), remove, removeErrorTitle);
    },

    restore: async (item: T): Promise<void> => {
      await run(item, confirmRestore(item), restore, restoreErrorTitle);
    },
  };
}
