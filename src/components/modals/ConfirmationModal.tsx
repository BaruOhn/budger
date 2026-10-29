"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";

import DialogModal from "@/components/modals/DialogModal";
import { Button } from "@/components/ui/Button";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;

  title: string;
  description: ReactNode;

  confirmVariant?: "primary" | "danger";

  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  errorMessage?: string;
}

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,

  title,
  description,

  confirmVariant = "primary",

  confirmLabel = "Potvrdit",
  pendingLabel = "Zpracovávám...",
  cancelLabel = "Zrušit",
  errorMessage = "Akci se nepodařilo dokončit. Zkus to prosím znovu.",
}: ConfirmationModalProps) {
  const [isPending, setIsPending] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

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

    try {
      await onConfirm();
    } catch {
      setError(errorMessage);
    } finally {
      setIsPending(false);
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
            variant={confirmVariant}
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
    />
  );
}
