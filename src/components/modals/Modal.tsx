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

import { cn } from "@/lib/utils";

import { useOptionalDialog } from "./DialogProvider";
import { getFocusableElements, trapTabKey } from "./focus-trap";
import type { ModalHeaderAction } from "./modal-actions";
import {
  isTopMostModal,
  lockBodyScroll,
  registerModal,
  unregisterModal,
} from "./modal-stack";
import ModalTitleBar from "./ModalTitleBar";
import { startSheetSwipe } from "./sheet-swipe";

/*
 * Tři šířky oken: `sm` (440 px) pro potvrzení a okna s 1–2 poli, `md`
 * (560 px) pro běžné formuláře a `lg` (720 px) pro okna se seznamem.
 * Výšku omezujeme na 85 % obrazovky, posouvá se jen obsah mezi hlavičkou
 * a patičkou.
 */
type ModalSize = "sm" | "md" | "lg";

const MODAL_SIZE_CLASS_NAMES: Record<ModalSize, string> = {
  sm: "w-[min(440px,calc(100vw-2rem))]",
  md: "w-[min(560px,calc(100vw-2rem))]",
  lg: "w-[min(720px,calc(100vw-2rem))]",
};

// Na mobilu je okno spodní list, který jde stáhnout dolů.
const MOBILE_SHEET_QUERY = "(max-width: 47.99rem)";

// Portál potřebuje `document`, proto okno vykreslíme až v prohlížeči.
const subscribeToClientEnvironment = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

interface ModalProps {
  onClose: () => void;
  children: ReactNode;

  title: ReactNode;
  // Ovládací prvek těsně pod nadpisem (datum s výběrem data), ne text.
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  backButtonRef?: Ref<HTMLButtonElement>;
  // Akce s položkou (Smazat, Archivovat…) jako ikony vlevo v hlavičce.
  headerActions?: readonly ModalHeaderAction[];

  /*
   * Jen u okna s formulářem (`useIsDirty`). Takové okno klik mimo nezavře
   * nikdy, aby se rozpracovaný formulář neztratil omylem; křížek a Escape
   * se při změnách zeptají „Zahodit změny?“.
   */
  isDirty?: boolean;

  // Během ukládání okno nejde zavřít, aby uživatel neodešel od rozpracované akce.
  busy?: boolean;

  header?: ReactNode;
  footer?: ReactNode;
  // Na mobilu jen tak vysoké jako obsah (krátká okna a potvrzení).
  fitContent?: boolean;
  size?: ModalSize;
  className?: string;
  contentClassName?: string;

  role?: "dialog" | "alertdialog";
  ariaDescribedBy?: string;
  closeButtonLabel?: string;
}

/**
 * Vykreslí okno nad stránkou, na mobilu jako spodní list. Hlídá fokus,
 * Escape a zavření s rozpracovanými změnami.
 *
 * Okno vykreslujeme jen otevřené, takže při každém otevření začne
 * s aktuálními údaji.
 */
export default function Modal({
  onClose,
  children,

  title,
  subtitle,
  onBack,
  backLabel = "Zpět",
  backButtonRef,
  headerActions = [],

  isDirty,
  busy = false,

  header,
  footer,
  fitContent = false,
  size = "md",
  className,
  contentClassName,

  role = "dialog",
  ariaDescribedBy,
  closeButtonLabel = "Zavřít dialog",
}: ModalProps) {
  const modalId = useId();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const dialog = useOptionalDialog();
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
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
    busyRef.current = busy;
    isDirtyRef.current = isDirty ?? false;

    requestCloseRef.current = async () => {
      if (busyRef.current) {
        return;
      }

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
  }, [onClose, busy, isDirty, dialog]);

  const backdropCloses = !busy && isDirty === undefined;

  useEffect(() => {
    registerModal(modalId);
    const unlockBodyScroll = lockBodyScroll();

    const previouslyFocusedElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      const dialogElement = dialogRef.current;

      if (!dialogElement || !isTopMostModal(modalId)) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        void requestCloseRef.current();
      } else if (event.key === "Tab") {
        trapTabKey(event, dialogElement);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    const animationFrameId = window.requestAnimationFrame(() => {
      const dialogElement = dialogRef.current;

      if (!dialogElement || !isTopMostModal(modalId)) {
        return;
      }

      // Fokus dáváme do obsahu, ne na křížek ani na Smazat v hlavičce.
      const focusableElements = getFocusableElements(dialogElement);
      const target =
        dialogElement.querySelector<HTMLElement>("[data-autofocus]") ??
        focusableElements.find(
          (element) =>
            !element.hasAttribute("data-modal-close") &&
            !element.hasAttribute("data-modal-header-action"),
        ) ??
        focusableElements[0] ??
        dialogElement;

      target.focus();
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
  }, [modalId]);

  /*
   * Dílčí pohled kreslíme do stejné posouvané plochy místo formuláře,
   * proto posunutí formuláře ukládáme a po návratu obnovíme.
   */
  const isSubView = onBack !== undefined;
  const contentRef = useRef<HTMLDivElement>(null);
  const formScrollTopRef = useRef(0);

  useLayoutEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = isSubView ? 0 : formScrollTopRef.current;
    }
  }, [isSubView]);

  /*
   * Zavření stažením dolů na mobilu. Táhnout jde jen za úchyt a hlavičku,
   * protože obsah se posouvá a tažení by se s ním pletlo.
   */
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

    startSheetSwipe(event, sheet, {
      needsConfirmation: () => isDirtyRef.current,
      close: () => onCloseRef.current(),
      requestClose: () => void requestCloseRef.current(),
    });
  };

  const dragHandleProps = busy ? {} : { onPointerDown: handleDragStart };

  if (!isClient) {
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
        aria-labelledby={titleId}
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
            !busy && "-mb-3 touch-none pb-3",
          )}
          {...dragHandleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-border-strong" />
        </div>

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            "p-5 sm:p-6 md:p-7",
            // Tlačítko v patičce musí zůstat nad lištou gest na iPhonu.
            "max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]",
          )}
        >
          <header
            className={cn(
              "shrink-0 space-y-5 pb-5",
              !busy && "max-md:touch-none",
            )}
            {...dragHandleProps}
          >
            <ModalTitleBar
              titleId={titleId}
              title={title}
              subtitle={subtitle}
              actions={headerActions}
              onBack={onBack}
              backLabel={backLabel}
              backButtonRef={backButtonRef}
              onClose={() => {
                if (isTopMostModal(modalId)) {
                  void requestCloseRef.current();
                }
              }}
              closeDisabled={busy}
              closeLabel={closeButtonLabel}
              hideCloseOnMobile={!busy}
            />

            {header}
          </header>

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
