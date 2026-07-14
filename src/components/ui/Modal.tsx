"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  contentClassName?: string;

  role?: "dialog" | "alertdialog";

  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;

  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
}

export default function Modal({
  isOpen,
  onClose,
  children,
  className,
  contentClassName,

  role = "dialog",

  ariaLabel = "Dialogové okno",
  ariaLabelledBy,
  ariaDescribedBy,

  closeOnEscape = true,
  closeOnBackdrop = true,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const closeOnEscapeRef = useRef(closeOnEscape);

  useEffect(() => {
    onCloseRef.current = onClose;
    closeOnEscapeRef.current = closeOnEscape;
  }, [onClose, closeOnEscape]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousBodyOverflow =
      document.body.style.overflow;

    const previouslyFocusedElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const getFocusableElements = () => {
      if (!dialogRef.current) {
        return [];
      }

      return Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          FOCUSABLE_SELECTOR,
        ),
      ).filter(
        (element) =>
          element.offsetParent !== null &&
          element.getAttribute("aria-hidden") !==
            "true",
      );
    };

    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (
        event.key === "Escape" &&
        closeOnEscapeRef.current
      ) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements =
        getFocusableElements();

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const firstElement =
        focusableElements[0];

      const lastElement =
        focusableElements[
          focusableElements.length - 1
        ];

      const activeElement =
        document.activeElement;

      const focusIsOutsideDialog =
        !dialogRef.current?.contains(
          activeElement,
        );

      if (
        event.shiftKey &&
        (activeElement === firstElement ||
          focusIsOutsideDialog)
      ) {
        event.preventDefault();
        lastElement.focus();
        return;
      }

      if (
        !event.shiftKey &&
        (activeElement === lastElement ||
          focusIsOutsideDialog)
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    document.body.style.overflow = "hidden";

    const animationFrameId =
      window.requestAnimationFrame(() => {
        const autoFocusTarget =
          dialogRef.current?.querySelector<HTMLElement>(
            "[data-autofocus]",
          );

        const firstFocusableElement =
          getFocusableElements()[0];

        (
          autoFocusTarget ??
          firstFocusableElement ??
          dialogRef.current
        )?.focus();
      });

    return () => {
      window.cancelAnimationFrame(
        animationFrameId,
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );

      document.body.style.overflow =
        previousBodyOverflow;

      if (
        previouslyFocusedElement?.isConnected
      ) {
        previouslyFocusedElement.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-50",
        "flex items-center justify-center",
        "p-4",
        "max-lg:block max-lg:p-0",
      )}
    >
      <button
        type="button"
        aria-label={
          closeOnBackdrop
            ? "Zavřít modal"
            : undefined
        }
        aria-hidden={!closeOnBackdrop}
        disabled={!closeOnBackdrop}
        className={cn(
          "absolute inset-0",
          "bg-overlay backdrop-blur-[2px]",
          "transition-opacity",
          !closeOnBackdrop &&
            "cursor-default",
        )}
        onClick={
          closeOnBackdrop
            ? onClose
            : undefined
        }
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className={cn(
          "relative z-10",
          "flex flex-col overflow-hidden",
          "border border-border",
          "bg-surface shadow-2xl",
          "outline-none",
          "transition-all duration-300",

          "max-h-[calc(100dvh-2rem)]",
          "w-[min(680px,calc(100vw-2rem))]",
          "rounded-3xl",

          "max-lg:fixed",
          "max-lg:bottom-0",
          "max-lg:left-0",
          "max-lg:right-0",
          "max-lg:h-[85dvh]",
          "max-lg:max-h-none",
          "max-lg:w-full",
          "max-lg:rounded-b-none",
          "max-lg:rounded-t-3xl",

          className,
        )}
        role={role}
        aria-modal="true"
        aria-label={
          ariaLabelledBy
            ? undefined
            : ariaLabel
        }
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
      >
        <div
          aria-hidden="true"
          className={cn(
            "mx-auto mt-3 shrink-0",
            "h-1.5 w-12",
            "rounded-full bg-border-strong",
            "lg:hidden",
          )}
        />

        <div
          className={cn(
            "min-h-0 flex-1",
            "overflow-y-auto",
            "p-5 pb-10 md:p-8",
            contentClassName,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}