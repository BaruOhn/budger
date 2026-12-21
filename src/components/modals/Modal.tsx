"use client";

import type { PointerEvent, ReactNode, Ref } from "react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Trash2, X, type LucideIcon } from "lucide-react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { useOptionalDialog } from "./DialogProvider";

// Prvky, na které jde přejít klávesou Tab; sdílí je i menu na mobilu.
export const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/*
 * Tři šířky oken: `sm` (440 px) pro potvrzení a okna s 1–2 poli, `md`
 * (560 px) pro běžné formuláře a `lg` (720 px) pro okna se seznamem.
 * Výšku omezujeme na 85 % obrazovky, posouvá se jen obsah mezi hlavičkou
 * a patičkou.
 */
export type ModalSize = "sm" | "md" | "lg";

const MODAL_SIZE_CLASS_NAMES: Record<ModalSize, string> = {
  sm: "w-[min(440px,calc(100vw-2rem))]",
  md: "w-[min(560px,calc(100vw-2rem))]",
  lg: "w-[min(720px,calc(100vw-2rem))]",
};

export interface ModalHeaderAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}

const MODAL_ICON_BUTTON_CLASS_NAME = cn(
  "flex size-10 items-center justify-center",
  "rounded-full bg-surface-subtle text-foreground-muted",
  "transition-[background-color,color,opacity,transform]",
  "hover:bg-surface-hover hover:text-foreground",
  "active:scale-95",
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-focus-ring/20",
  "disabled:cursor-not-allowed disabled:opacity-40",
);

// Na mobilu je okno spodní list, který jde stáhnout dolů.
const MOBILE_SHEET_QUERY = "(max-width: 47.99rem)";

// Tah začne až po 8 px, aby klepnutí na tlačítko v hlavičce zůstalo klikem.
const DRAG_START_DISTANCE = 8;
const CLOSE_DISTANCE_RATIO = 0.25;
const CLOSE_VELOCITY = 0.5;
const SHEET_ANIMATION_MS = 200;

// Otevřená okna od nejspodnějšího; Escape a klávesnici obsluhuje jen horní.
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

// Počítadlo, protože okna se můžou otevřít nad sebou (dotaz nad formulářem).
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

// Portál potřebuje `document`, proto okno vykreslíme až v prohlížeči.
const subscribeToClientEnvironment = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;

  children: ReactNode;

  title?: ReactNode;
  // Ovládací prvek těsně pod nadpisem (datum s výběrem data), ne text.
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel?: string;

  backButtonRef?: Ref<HTMLButtonElement>;

  /*
   * Akce s položkou (Smazat, Archivovat…) jako ikony vlevo v hlavičce.
   * Křížek necháváme samotný vpravo, aby se Smazat nedalo kliknout místo
   * zavření.
   */
  headerActions?: readonly ModalHeaderAction[];

  /*
   * Jen u okna s formulářem (`useIsDirty`). Takové okno klik mimo nezavře
   * nikdy, aby se rozpracovaný formulář neztratil omylem; křížek a Escape
   * se při změnách zeptají „Zahodit změny?“.
   */
  isDirty?: boolean;

  header?: ReactNode;
  footer?: ReactNode;

  // Na mobilu jen tak vysoké jako obsah (krátká okna a potvrzení).
  fitContent?: boolean;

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

  title,
  subtitle,
  onBack,
  backLabel = "Zpět",
  backButtonRef,
  headerActions = [],
  isDirty,

  header,
  footer,

  fitContent = false,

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

  const titleId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);

  const onCloseRef = useRef(onClose);

  const closeOnEscapeRef = useRef(closeOnEscape);

  const dialog = useOptionalDialog();

  const isDirtyRef = useRef(isDirty ?? false);

  // Dotaz je další okno nad tímto, Escape v něm proto zavře jen dotaz.
  const requestCloseRef = useRef(async () => {});

  const isClient = useSyncExternalStore(
    subscribeToClientEnvironment,
    getClientSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    onCloseRef.current = onClose;
    closeOnEscapeRef.current = closeOnEscape;
    isDirtyRef.current = isDirty ?? false;

    requestCloseRef.current = async () => {
      if (isDirtyRef.current && dialog) {
        const discard = await dialog.confirm({
          title: "Zahodit změny?",
          description: "Rozpracované změny v okně se neuloží.",
          tone: "danger",
          confirmLabel: "Zahodit změny",
          cancelLabel: "Pokračovat v úpravách",
        });

        if (!discard) {
          return;
        }
      }

      onCloseRef.current();
    };
  }, [onClose, closeOnEscape, isDirty, dialog]);

  const backdropCloses = closeOnBackdrop && isDirty === undefined;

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
        void requestCloseRef.current();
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

      // Fokus dáváme do obsahu, ne na křížek ani na Smazat v hlavičce.
      const firstContentFocusableElement = focusableElements.find(
        (element) =>
          !element.hasAttribute("data-modal-close") &&
          !element.hasAttribute("data-modal-header-action"),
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

  /*
   * Dílčí pohled kreslíme do stejné posouvané plochy místo formuláře,
   * proto posunutí formuláře ukládáme a po návratu obnovíme.
   */
  const isSubView = onBack !== undefined;

  const contentRef = useRef<HTMLDivElement>(null);

  const formScrollTopRef = useRef(0);

  useLayoutEffect(() => {
    if (isOpen) {
      formScrollTopRef.current = 0;
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = isSubView ? 0 : formScrollTopRef.current;
    }
  }, [isSubView]);

  /*
   * Zavření stažením dolů na mobilu. Táhnout jde jen za úchyt a hlavičku,
   * protože obsah se posouvá a tažení by se s ním pletlo. Povolujeme ho
   * jen tam, kde jde okno zavřít i křížkem (ne během ukládání).
   */
  const canSwipeClose =
    showCloseButton && !closeButtonDisabled && closeOnEscape;

  // Ukazatel sledujeme na celém okně prohlížeče: myš po vyjetí z úchytu
  // míří na jiné prvky (prst je k prvku přichycený sám).
  const handleDragStart = (event: PointerEvent<HTMLElement>) => {
    const sheet = dialogRef.current;

    if (
      !sheet ||
      !event.isPrimary ||
      (event.pointerType === "mouse" && event.button !== 0) ||
      !window.matchMedia(MOBILE_SHEET_QUERY).matches ||
      !isTopMostModal(modalId)
    ) {
      return;
    }

    const { pointerId } = event;
    const startY = event.clientY;
    const startTime = event.timeStamp;

    let offset = 0;
    let dragging = false;

    const stopTracking = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
    };

    const animateTo = (transform: string) => {
      sheet.style.transition = `transform ${SHEET_ANIMATION_MS}ms ease-out`;
      sheet.style.transform = transform;
    };

    function handleMove(moveEvent: globalThis.PointerEvent) {
      if (moveEvent.pointerId !== pointerId) {
        return;
      }

      offset = Math.max(0, moveEvent.clientY - startY);

      if (!dragging) {
        if (offset < DRAG_START_DISTANCE) {
          return;
        }

        dragging = true;
        sheet!.style.transition = "none";
      }

      sheet!.style.transform = `translateY(${offset}px)`;
    }

    function handleUp(upEvent: globalThis.PointerEvent) {
      if (upEvent.pointerId !== pointerId) {
        return;
      }

      stopTracking();

      if (!dragging) {
        return;
      }

      // Klik, který prohlížeč po tahu vyšle, nemá nic spustit.
      window.addEventListener("click", suppressClick, {
        capture: true,
        once: true,
      });
      window.setTimeout(
        () => window.removeEventListener("click", suppressClick, true),
        0,
      );

      const velocity = offset / Math.max(1, upEvent.timeStamp - startTime);

      const shouldClose =
        offset > sheet!.offsetHeight * CLOSE_DISTANCE_RATIO ||
        (offset > DRAG_START_DISTANCE * 4 && velocity > CLOSE_VELOCITY);

      if (shouldClose && !isDirtyRef.current) {
        animateTo("translateY(100%)");
        window.setTimeout(() => onCloseRef.current(), SHEET_ANIMATION_MS);
        return;
      }

      animateTo("");

      if (shouldClose) {
        void requestCloseRef.current();
      }
    }

    function handleCancel(cancelEvent: globalThis.PointerEvent) {
      if (cancelEvent.pointerId !== pointerId) {
        return;
      }

      stopTracking();
      animateTo("");
    }

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
  };

  const dragHandleProps = canSwipeClose
    ? { onPointerDown: handleDragStart }
    : {};

  // V dílčím pohledu je vlevo tlačítko zpět, akce tam nepatří.
  const visibleHeaderActions = onBack ? [] : headerActions;
  const labelledBy = ariaLabelledBy ?? (title ? titleId : undefined);

  /*
   * Na mobilu křížek skrýváme, protože okno zavře stažení dolů. Pro
   * čtečky a klávesnici zůstává, těm tažení nic nenahradí.
   */
  const closeButtonVisibility = canSwipeClose
    ? "max-md:sr-only max-md:focus-within:not-sr-only"
    : undefined;

  const closeButton = (
    <button
      type="button"
      data-modal-close
      aria-label={closeButtonLabel}
      disabled={closeButtonDisabled}
      onClick={() => {
        if (closeButtonDisabled || !isTopMostModal(modalId)) {
          return;
        }

        void requestCloseRef.current();
      }}
      className={MODAL_ICON_BUTTON_CLASS_NAME}
    >
      <X size={20} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );

  if (!isClient || !isOpen) {
    return null;
  }

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50",
        "flex items-center justify-center",
        "p-4",
        "max-md:block max-md:p-0",
      )}
      data-modal-root
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0",
          "bg-overlay backdrop-blur-[2px]",
          "transition-opacity",
          !backdropCloses && "cursor-default",
        )}
        onClick={() => {
          if (backdropCloses && isTopMostModal(modalId)) {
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
          "bg-surface shadow-overlay",
          "outline-none",
          "transition-all duration-300",

          "max-h-[min(85dvh,47.5rem)]",
          MODAL_SIZE_CLASS_NAMES[size],
          "rounded-surface",

          "max-md:fixed",
          "max-md:bottom-0",
          "max-md:left-0",
          "max-md:right-0",
          fitContent
            ? ["max-md:h-auto", "max-md:max-h-[calc(100dvh-1rem)]"]
            : ["max-md:h-[85dvh]", "max-md:max-h-none"],
          "max-md:w-full",
          "max-md:rounded-b-none",
          "max-md:rounded-t-surface",

          className,
        )}
        role={role}
        aria-modal="true"
        aria-label={labelledBy ? undefined : ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={ariaDescribedBy}
      >
        {/*
         * Úchyt pro tažení je celý pruh nahoře, ne jen čárka. `touch-none`
         * zabrání, aby prohlížeč při tahu posouval nebo obnovoval stránku.
         */}
        <div
          aria-hidden="true"
          className={cn(
            "shrink-0 pt-3 md:hidden",
            canSwipeClose && "-mb-3 touch-none pb-3",
          )}
          {...dragHandleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-border-strong" />
        </div>

        {/* Bez nadpisu dáváme křížek do rohu okna. */}
        {showCloseButton && !title && (
          <div className={closeButtonVisibility}>
            <div className="absolute right-4 top-4 z-20">{closeButton}</div>
          </div>
        )}

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            "p-5 sm:p-6 md:p-7",
            // Tlačítko v patičce musí zůstat nad lištou gest na iPhonu.
            "max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]",

            containerClassName,
          )}
        >
          {(title || header) && (
            <header
              className={cn(
                "shrink-0 space-y-5 pb-5",
                canSwipeClose && "max-md:touch-none",
              )}
              {...dragHandleProps}
            >
              {title && (
                <div>
                  {/* Odsazení drží nadpis na středu i s tlačítky po stranách. */}
                  <div
                    className={cn(
                      "relative flex min-h-10 items-center justify-center",
                      visibleHeaderActions.length > 1 ? "px-24" : "px-12",
                    )}
                  >
                    {visibleHeaderActions.length > 0 && (
                      <div className="absolute left-0 top-0 flex gap-1">
                        {visibleHeaderActions.map((action) => {
                          const Icon = action.icon;

                          return (
                            <button
                              key={action.label}
                              type="button"
                              data-modal-header-action
                              onClick={action.onClick}
                              disabled={action.disabled}
                              aria-label={action.label}
                              title={action.label}
                              className={cn(
                                MODAL_ICON_BUTTON_CLASS_NAME,
                                action.tone === "danger" &&
                                  "hover:bg-danger-subtle hover:text-danger",
                              )}
                            >
                              <Icon
                                size={18}
                                strokeWidth={2.25}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {onBack && (
                      <button
                        ref={backButtonRef}
                        type="button"
                        onClick={onBack}
                        aria-label={backLabel}
                        className={cn(
                          MODAL_ICON_BUTTON_CLASS_NAME,
                          "absolute left-0 top-0",
                        )}
                      >
                        <ArrowLeft
                          size={20}
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                      </button>
                    )}

                    <h2 id={titleId} className={cn(TEXT.title, "text-center")}>
                      {title}
                    </h2>

                    {showCloseButton && (
                      <div className={closeButtonVisibility}>
                        <div className="absolute right-0 top-0">
                          {closeButton}
                        </div>
                      </div>
                    )}
                  </div>

                  {subtitle && (
                    <div className="mt-1 flex justify-center">{subtitle}</div>
                  )}
                </div>
              )}

              {header}
            </header>
          )}

          <div
            ref={contentRef}
            onScroll={(event) => {
              if (!isSubView) {
                formScrollTopRef.current = event.currentTarget.scrollTop;
              }
            }}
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

/**
 * Sestaví `headerActions` v jednotném pořadí: vedlejší akce (Pozastavit,
 * Archivovat…), nakonec Smazat.
 */
export function modalItemActions({
  actions = [],
  onDelete,
  deleteLabel = "Smazat",
  disabled = false,
}: {
  actions?: readonly Omit<ModalHeaderAction, "tone" | "disabled">[];
  onDelete?: () => void;
  deleteLabel?: string;
  disabled?: boolean;
}): ModalHeaderAction[] {
  return [
    ...actions.map((action) => ({ ...action, disabled })),
    ...(onDelete
      ? [
          {
            label: deleteLabel,
            icon: Trash2,
            onClick: onDelete,
            tone: "danger" as const,
            disabled,
          },
        ]
      : []),
  ];
}

function suppressClick(event: globalThis.MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
}
