"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import DialogModal from "@/components/modals/DialogModal";
import { Button } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/action-result";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<ActionResult<unknown>>;

  title: string;
  description: ReactNode;

  // Volitelný obsah pod popisem, např. pole pro ověření heslem.
  children?: ReactNode;

  confirmVariant?: "primary" | "danger";

  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
}

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,

  title,
  description,
  children,

  confirmVariant = "primary",

  confirmLabel = "Potvrdit",
  pendingLabel = "Zpracovávám...",
  cancelLabel = "Zrušit",
}: ConfirmationModalProps) {
  const [isPending, setIsPending] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setError(null);
    onClose();
  };

  const handleConfirm = async () => {
    if (isPending) {
      return;
    }

    setIsPending(true);
    setError(null);

    const result = await onConfirm();

    setIsPending(false);

    if (!result.ok) {
      setError(result.error);
    }
  };

  return (
    <DialogModal
      isOpen={isOpen}
      onClose={handleClose}
      role="alertdialog"
      tone={confirmVariant === "danger" ? "danger" : "primary"}
      title={title}
      description={description}
      error={error}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      footer={
        <>
          <Button
            type="button"
            // Potvrzení smazání plným červeným tlačítkem (MOD1b).
            variant={confirmVariant === "danger" ? "dangerSolid" : "primary"}
            disabled={isPending}
            aria-busy={isPending}
            onClick={() => {
              void handleConfirm();
            }}
          >
            {isPending && (
              <LoaderCircle
                size={17}
                className="animate-spin"
                aria-hidden="true"
              />
            )}

            {isPending ? pendingLabel : confirmLabel}
          </Button>

          <Button
            type="button"
            variant="secondary"
            disabled={isPending}
            data-autofocus
            onClick={handleClose}
          >
            {cancelLabel}
          </Button>
        </>
      }
    >
      {children}
    </DialogModal>
  );
}
