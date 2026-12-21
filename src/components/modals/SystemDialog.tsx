"use client";

import DialogModal from "@/components/modals/DialogModal";
import { Button } from "@/components/ui/Button";

import type { DialogRequest } from "./dialog.types";

/** Vykreslí jeden požadavek z fronty `DialogProvider`. */
export default function SystemDialog({
  request,
  onAlertClose,
  onConfirmResolve,
}: {
  request: DialogRequest;
  onAlertClose: () => void;
  onConfirmResolve: (confirmed: boolean) => void;
}) {
  if (request.kind === "alert") {
    const { title, description, confirmLabel = "Rozumím" } = request.options;

    return (
      <DialogModal
        isOpen
        onClose={onAlertClose}
        role="alertdialog"
        title={title}
        description={description}
        footer={
          <Button
            type="button"
            variant="primary"
            data-autofocus
            onClick={onAlertClose}
          >
            {confirmLabel}
          </Button>
        }
      />
    );
  }

  const {
    title,
    description,
    tone = "primary",
    confirmLabel = "Potvrdit",
    cancelLabel = "Zrušit",
  } = request.options;

  // Fokus dáváme na Zrušit (`data-autofocus`), aby Enter omylem nic nesmazal.
  return (
    <DialogModal
      isOpen
      onClose={() => onConfirmResolve(false)}
      role="alertdialog"
      title={title}
      description={description}
      footer={
        <>
          <Button
            type="button"
            variant={tone === "danger" ? "dangerSolid" : "primary"}
            onClick={() => onConfirmResolve(true)}
          >
            {confirmLabel}
          </Button>

          <Button
            type="button"
            variant="secondary"
            data-autofocus
            onClick={() => onConfirmResolve(false)}
          >
            {cancelLabel}
          </Button>
        </>
      }
    />
  );
}
