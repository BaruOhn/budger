"use client";

import type { ReactNode } from "react";
import { useId } from "react";

import Modal from "@/components/modals/Modal";
import InlineAlert from "@/components/ui/InlineAlert";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vykreslí malé okno s nadpisem, sdělením a tlačítky – základ upozornění
 * a potvrzení (`SystemDialog`, `ConfirmationModal`).
 */
export default function DialogModal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  error,
  role = "dialog",
  busy = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer: ReactNode;
  error?: ReactNode;
  role?: "dialog" | "alertdialog";
  busy?: boolean;
}) {
  const descriptionId = useId();
  const errorId = useId();

  // Sdělení i chybu přečte čtečka spolu s nadpisem.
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
      busy={busy}
      fitContent
      title={title}
      footer={<div className="flex flex-col gap-3">{footer}</div>}
      contentClassName="space-y-5"
    >
      {/* Sdělení dáváme do obsahu, hlavička okna má jen nadpis. */}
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
