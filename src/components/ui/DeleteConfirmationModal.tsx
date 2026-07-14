"use client";

import type { ReactNode } from "react";
import {
  useEffect,
  useId,
  useState,
} from "react";
import { LoaderCircle } from "lucide-react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;

  title: string;
  description: ReactNode;

  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  errorMessage?: string;
}

export default function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,

  title,
  description,

  confirmLabel = "Trvale smazat",
  pendingLabel = "Mažu...",
  cancelLabel = "Zrušit",
  errorMessage = "Mazání se nepodařilo dokončit. Zkuste to prosím znovu.",
}: DeleteConfirmationModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();

  const [isPending, setIsPending] =
    useState(false);

  const [error, setError] = useState<
    string | null
  >(null);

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

  const describedBy = error
    ? `${descriptionId} ${errorId}`
    : descriptionId;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      role="alertdialog"
      ariaLabelledBy={titleId}
      ariaDescribedBy={describedBy}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      className="
        w-[min(440px,calc(100vw-2rem))]
        max-lg:h-auto
        max-lg:max-h-[calc(100dvh-1rem)]
      "
      contentClassName="
        p-5 pb-6
        md:p-7
      "
    >
      <div>
        <h2
          id={titleId}
          className="
            text-xl font-black
            tracking-tight
            text-center
            text-foreground
          "
        >
          {title}
        </h2>

        <div
          id={descriptionId}
          className="
            mt-3
            text-sm font-medium text-center
            leading-relaxed
            text-foreground-muted
          "
        >
          {description}
        </div>
      </div>

      {error && (
        <div
          id={errorId}
          role="alert"
          className="
            mt-5
            rounded-2xl
            border border-danger
            bg-danger-subtle
            px-4 py-3
            text-sm font-bold
            text-danger
          "
        >
          {error}
        </div>
      )}

      <div className="mt-7 flex flex-col gap-3">
        <Button
          type="button"
          variant="danger"
          disabled={isPending}
          aria-busy={isPending}
          onClick={() => {
            void handleConfirm();
          }}
          className="w-full"
        >
          {isPending && (
            <LoaderCircle
              size={17}
              className="animate-spin"
              aria-hidden="true"
            />
          )}

          {isPending
            ? pendingLabel
            : confirmLabel}
        </Button>

        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          data-autofocus
          onClick={handleClose}
          className="w-full"
        >
          {cancelLabel}
        </Button>
      </div>
    </Modal>
  );
}