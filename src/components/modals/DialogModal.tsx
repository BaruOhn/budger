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
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();

  const describedBy = [
    description ? descriptionId : null,
    error ? errorId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      role={role}
      ariaLabelledBy={titleId}
      ariaDescribedBy={describedBy || undefined}
      closeOnEscape={closeOnEscape}
      closeOnBackdrop={closeOnBackdrop}
      closeButtonDisabled={closeButtonDisabled}
      className="
      max-lg:h-auto
      max-lg:max-h-[calc(100dvh-1rem)]
    "
      header={
        <>
          <h2
            id={titleId}
            className="
            text-center
            text-xl font-black
            tracking-tight
            text-foreground
          "
          >
            {title}
          </h2>

          {description && (
            <div
              id={descriptionId}
              className="
              mt-2
              text-center
              text-sm font-medium
              leading-relaxed
              text-foreground-muted
            "
            >
              {description}
            </div>
          )}
        </>
      }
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
