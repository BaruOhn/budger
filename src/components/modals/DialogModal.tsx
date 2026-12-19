"use client";

import type { ReactNode } from "react";
import { useId } from "react";

import Modal from "@/components/modals/Modal";
import InlineAlert from "@/components/ui/InlineAlert";

import type { DialogTone } from "./dialog.types";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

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
  const descriptionId = useId();

  const errorId = useId();

  // Sdělení i chyba popisují dialog (čtečka je přečte s nadpisem).
  const describedBy =
    [description ? descriptionId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      role={role}
      ariaDescribedBy={describedBy}
      closeOnEscape={closeOnEscape}
      closeOnBackdrop={closeOnBackdrop}
      closeButtonDisabled={closeButtonDisabled}
      fitContent
      title={title}
      footer={<div className="flex flex-col gap-3">{footer}</div>}
      contentClassName="space-y-5"
    >
      {/*
       * Sdělení dialogu je v obsahu, ne jako podnadpis – hlavička okna
       * má jen nadpis (MOD1b).
       */}
      {description && (
        <div
          id={descriptionId}
          className={cn(
            TEXT.text,
            "text-center leading-relaxed text-foreground-muted",
          )}
        >
          {description}
        </div>
      )}

      {children}

      {error && (
        <InlineAlert id={errorId} tone="danger">
          {error}
        </InlineAlert>
      )}
    </Modal>
  );
}
