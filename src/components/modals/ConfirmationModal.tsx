"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import DialogModal from "@/components/modals/DialogModal";
import { Button } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/action-result";

const CONNECTION_ERROR_MESSAGE =
  "Spojení se serverem se nepodařilo. Zkontroluj připojení a zkus to znovu.";

/**
 * Potvrzovací okno, které samo spustí server action a ukáže její chybu.
 *
 * Během zpracování okno nejde zavřít, aby uživatel neodešel od
 * rozpracované akce.
 */
export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmVariant = "primary",
  confirmLabel = "Potvrdit",
  pendingLabel = "Zpracovávám…",
  cancelLabel = "Zrušit",
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<ActionResult<unknown>>;
  title: string;
  description: ReactNode;
  // Obsah pod popisem, např. pole pro ověření heslem.
  children?: ReactNode;
  confirmVariant?: "primary" | "danger";
  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
}) {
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

    try {
      const result = await onConfirm();

      if (!result.ok) {
        setError(result.error);
      }
    } catch {
      // Server action vyhodí jen při výpadku spojení.
      setError(CONNECTION_ERROR_MESSAGE);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <DialogModal
      isOpen={isOpen}
      onClose={handleClose}
      role="alertdialog"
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
