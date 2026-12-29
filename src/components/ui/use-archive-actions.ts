"use client";

import { useState } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";
import { useServerAction } from "@/components/ui/use-server-action";
import type { ActionResult } from "@/lib/action-result";

interface ArchivableItem {
  // Kolik záznamů položku používá.
  usage: { total: number };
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
 * Spravuje okno úpravy položky a její smazání, archivaci a obnovení
 * s potvrzením a chybovou hláškou.
 *
 * Sdílí ho Kategorie a Štítky, aby se chovaly stejně. Dokud jedna akce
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
  const dialog = useDialog();
  const { run: runAction, isPending } = useServerAction();

  // `null` je nová položka, `undefined` zavřené okno.
  const [editing, setEditing] = useState<T | null | undefined>();

  const run = async (
    item: T,
    confirm: ConfirmDialogOptions,
    action: (item: T) => Promise<ActionResult<unknown>>,
    errorTitle: string,
  ): Promise<boolean> => {
    if (isPending || !(await dialog.confirm(confirm))) {
      return false;
    }

    return runAction(() => action(item), { errorTitle });
  };

  const closeEditor = () => setEditing(undefined);

  const removeEditing = async () => {
    if (!editing || isPending || (canRemove && !(await canRemove(editing)))) {
      return;
    }

    if (await run(editing, confirmRemove(editing), remove, removeErrorTitle)) {
      closeEditor();
    }
  };

  return {
    editing,
    openNew: () => setEditing(null),
    openEditor: (item: T) => setEditing(item),
    closeEditor,

    // Používanou položku jde jen archivovat, nepoužitou smazat.
    onArchive: editing && editing.usage.total > 0 ? removeEditing : undefined,
    onDelete: editing && editing.usage.total === 0 ? removeEditing : undefined,

    restore: async (item: T): Promise<void> => {
      await run(item, confirmRestore(item), restore, restoreErrorTitle);
    },
  };
}
