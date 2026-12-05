"use client";

import type { ReactNode } from "react";
import { useId } from "react";

import Modal from "@/components/modals/Modal";
import InlineAlert from "@/components/ui/InlineAlert";
import { cn } from "@/lib/utils";

import type { DialogTone } from "./dialog.types";

interface DialogModalProps {
  isOpen: boolean;
  onClose: () => void;

  title: ReactNode;
  description?: ReactNode;

  children?: ReactNode;
  footer: ReactNode;
  error?: ReactNode;

  tone?: DialogTone;

  role?: "dialog" | "alertdialog";

  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  closeButtonDisabled?: boolean;
}

export default function DialogModal({
  isOpen,
  onClose,

  title,
  description,

  children,
  footer,
  error,
  role = "dialog",

  closeOnEscape = true,
  closeOnBackdrop = true,
  closeButtonDisabled = false,
}: DialogModalProps) {
  const errorId = useId();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      role={role}
      ariaDescribedBy={error ? errorId : undefined}
      closeOnEscape={closeOnEscape}
      closeOnBackdrop={closeOnBackdrop}
      closeButtonDisabled={closeButtonDisabled}
      fitContent
      title={title}
      description={description}
      footer={<div className="flex flex-col gap-3">{footer}</div>}
      contentClassName={cn("space-y-5", !children && !error && "hidden")}
    >
      {children}

      {error && (
        <InlineAlert id={errorId} tone="danger">
          {error}
        </InlineAlert>
      )}
    </Modal>
  );
}
