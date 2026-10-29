"use client";

import type { ReactNode } from "react";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

import { X } from "lucide-react";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export type ModalSize = "sm" | "md" | "lg" | "xl";

const MODAL_SIZE_CLASS_NAMES: Record<ModalSize, string> = {
  sm: "w-[min(420px,calc(100vw-2rem))]",
  md: "w-[min(620px,calc(100vw-2rem))]",
  lg: "w-[min(760px,calc(100vw-2rem))]",
  xl: "w-[min(960px,calc(100vw-2rem))]",
};

const modalStack: string[] = [];

let bodyScrollLockCount = 0;
let originalBodyOverflow = "";

function registerModal(modalId: string) {
  const existingIndex = modalStack.indexOf(modalId);

  if (existingIndex >= 0) {
    modalStack.splice(existingIndex, 1);
  }

  modalStack.push(modalId);
}

function unregisterModal(modalId: string) {
  const modalIndex = modalStack.lastIndexOf(modalId);

  if (modalIndex >= 0) {
    modalStack.splice(modalIndex, 1);
  }
}

function isTopMostModal(modalId: string) {
  return modalStack[modalStack.length - 1] === modalId;
}

function lockBodyScroll() {
  if (bodyScrollLockCount === 0) {
    originalBodyOverflow = document.body.style.overflow;
  }

  bodyScrollLockCount += 1;
  document.body.style.overflow = "hidden";

  return () => {
    bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1);

    if (bodyScrollLockCount === 0) {
      document.body.style.overflow = originalBodyOverflow;
    }
  };
}

const subscribeToClientEnvironment = () => {
  return () => {};
};

const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;

  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;

  size?: ModalSize;

  className?: string;
  containerClassName?: string;
  contentClassName?: string;

  role?: "dialog" | "alertdialog";

  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;

  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;

  showCloseButton?: boolean;
  closeButtonDisabled?: boolean;
  closeButtonLabel?: string;
}

export default function Modal({
  isOpen,
  onClose,

  children,
  header,
  footer,

  size = "md",

  className,
  containerClassName,
  contentClassName,

  role = "dialog",

  ariaLabel = "Dialogové okno",
  ariaLabelledBy,
  ariaDescribedBy,

  closeOnEscape = true,
  closeOnBackdrop = true,

  showCloseButton = true,
  closeButtonDisabled = false,
  closeButtonLabel = "Zavřít dialog",
}: ModalProps) {
  const modalId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);

  const onCloseRef = useRef(onClose);

  const closeOnEscapeRef = useRef(closeOnEscape);

  const isClient = useSyncExternalStore(
    subscribeToClientEnvironment,
    getClientSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    onCloseRef.current = onClose;
    closeOnEscapeRef.current = closeOnEscape;
  }, [onClose, closeOnEscape]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    registerModal(modalId);

    const unlockBodyScroll = lockBodyScroll();

    const previouslyFocusedElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const getFocusableElements = () => {
      if (!dialogRef.current) {
        return [];
      }

      return Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          element.offsetParent !== null &&
          element.closest('[aria-hidden="true"]') === null,
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopMostModal(modalId)) {
        return;
      }

      if (event.key === "Escape" && closeOnEscapeRef.current) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements = getFocusableElements();

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const firstElement = focusableElements[0];

      const lastElement = focusableElements[focusableElements.length - 1];

      const activeElement = document.activeElement;

      const focusIsOutsideDialog = !dialogRef.current?.contains(activeElement);

      if (
        event.shiftKey &&
        (activeElement === firstElement || focusIsOutsideDialog)
      ) {
        event.preventDefault();
        lastElement.focus();
        return;
      }

      if (
        !event.shiftKey &&
        (activeElement === lastElement || focusIsOutsideDialog)
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    const animationFrameId = window.requestAnimationFrame(() => {
      if (!isTopMostModal(modalId)) {
        return;
      }

      const autoFocusTarget =
        dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]");

      const focusableElements = getFocusableElements();

      const firstContentFocusableElement = focusableElements.find(
        (element) => !element.hasAttribute("data-modal-close"),
      );

      const firstFocusableElement = focusableElements[0];

      (
        autoFocusTarget ??
        firstContentFocusableElement ??
        firstFocusableElement ??
        dialogRef.current
      )?.focus();
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);

      document.removeEventListener("keydown", handleKeyDown);

      const wasTopMost = isTopMostModal(modalId);

      unregisterModal(modalId);
      unlockBodyScroll();

      if (wasTopMost && previouslyFocusedElement?.isConnected) {
        previouslyFocusedElement.focus();
      }
    };
  }, [isOpen, modalId]);

  if (!isClient || !isOpen) {
    return null;
  }

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50",
        "flex items-center justify-center",
        "p-4",
        "max-lg:block max-lg:p-0",
      )}
      data-modal-root
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0",
          "bg-overlay backdrop-blur-[2px]",
          "transition-opacity",
          !closeOnBackdrop && "cursor-default",
        )}
        onClick={() => {
          if (closeOnBackdrop && isTopMostModal(modalId)) {
            onCloseRef.current();
          }
        }}
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className={cn(
          "relative z-10",
          "flex flex-col overflow-hidden",
          "bg-surface shadow-2xl",
          "outline-none",
          "transition-all duration-300",

          "max-h-[calc(100dvh-2rem)]",
          MODAL_SIZE_CLASS_NAMES[size],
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
        aria-label={ariaLabelledBy ? undefined : ariaLabel}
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

        {showCloseButton && (
          <button
            type="button"
            data-modal-close
            aria-label={closeButtonLabel}
            disabled={closeButtonDisabled}
            onClick={() => {
              if (closeButtonDisabled || !isTopMostModal(modalId)) {
                return;
              }

              onCloseRef.current();
            }}
            className={cn(
              "absolute right-4 top-4 z-20",
              "flex size-10",
              "items-center justify-center",
              "rounded-full",
              "bg-surface-subtle",
              "text-foreground-muted",
              "transition-[background-color,color,opacity,transform]",
              "hover:bg-surface-hover",
              "hover:text-foreground",
              "active:scale-95",
              "focus-visible:outline-none",
              "focus-visible:ring-4",
              "focus-visible:ring-focus-ring/20",
              "disabled:cursor-not-allowed",
              "disabled:opacity-40",
              "max-lg:right-4 max-lg:top-4",
            )}
          >
            <X size={20} strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            "p-5 sm:p-6 md:p-7",

            containerClassName,
          )}
        >
          {header && <header className="shrink-0 pb-5">{header}</header>}

          <div
            className={cn(
              "min-h-0 min-w-0 flex-1",
              "-mx-1 px-1 py-1",

              "overflow-y-auto",
              "overflow-x-hidden",
              "overscroll-contain",

              contentClassName,
            )}
          >
            {children}
          </div>

          {footer && <footer className="shrink-0 pt-5">{footer}</footer>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
