"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Minus,
  FileUp,
  PenSquare,
  Target,
  LucideIcon,
} from "lucide-react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { useMobileMenu } from "@/components/ui/MobileMenuProvider";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

import { Button } from "./Button";

interface FloatingActionItem {
  readonly id: string;
  readonly label: string;
  readonly icon: "upload" | "edit" | "target" | "plus" | "minus";
  readonly href?: string;
}

interface FloatingActionButtonProps {
  actions?: readonly FloatingActionItem[];
  onAction?: (id: string) => void;
  className?: string;
}

const subscribeNothing = () => () => {};

const ICON_MAP: Record<FloatingActionItem["icon"], LucideIcon> = {
  upload: FileUp,
  edit: PenSquare,
  target: Target,
  plus: Plus,
  minus: Minus,
};

/**
 * Vykreslí plovoucí tlačítko nad spodní lištou na mobilu.
 *
 * Víc akcí rozbalí do nabídky, jedinou spustí rovnou.
 */
export default function FloatingActionButton({
  actions = [],
  onAction,
  className,
}: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const mobileMenu = useMobileMenu();

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handler);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);
  const isClient = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );

  // Přes otevřené mobilní menu tlačítko nezobrazujeme.
  if (mobileMenu?.isOpen || !isClient) {
    return null;
  }

  const handleMainButtonClick = () => {
    if (actions.length === 1) {
      const action = actions[0];

      if (action.href) {
        router.push(action.href);
      }

      onAction?.(action.id);
      return;
    }

    if (actions.length > 1) {
      setIsOpen((current) => !current);
    }
  };

  return createPortal(
    <div
      ref={containerRef}
      className={cn(
        /*
         * Jen na mobilu nad spodní lištou; jinde jsou akce u nadpisu.
         * Vrstva je pod okny (`z-50`), protože okno otevřené hned při
         * načtení stránky se vykreslí dřív než tlačítko.
         */
        "fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40",
        "md:hidden",
        "flex flex-col items-end gap-3",
        className,
      )}
    >
      {isOpen && actions.length > 1 && (
        <div
          className={cn(
            "mb-2 min-w-60 overflow-hidden",
            "rounded-surface",
            "bg-surface shadow-overlay",
          )}
        >
          <ul className="divide-y divide-border">
            {actions.map((action) => (
              <li
                key={action.id}
                // Rohy podle nabídky, aby čáru zaměřené položky neuřízla.
                className="first:*:rounded-t-surface last:*:rounded-b-surface"
              >
                <ActionItem
                  action={action}
                  onClick={() => {
                    setIsOpen(false);
                    onAction?.(action.id);
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button
        variant="icon"
        size="lg"
        className={cn(
          "size-16",
          "bg-primary text-primary-foreground",
          "shadow-floating",
          "hover:bg-primary-hover",
          "hover:text-primary-foreground",
          "transition-transform duration-300",
          isOpen && "rotate-45",
        )}
        onClick={handleMainButtonClick}
        aria-haspopup={actions.length > 1 ? "menu" : undefined}
        aria-expanded={actions.length > 1 ? isOpen : undefined}
        aria-label={
          actions.length === 1
            ? actions[0].label
            : isOpen
              ? "Zavřít nabídku akcí"
              : "Přidat"
        }
      >
        <Plus size={28} aria-hidden="true" />
      </Button>
    </div>,
    document.body,
  );
}

function ActionItem({
  action,
  onClick,
}: {
  action: FloatingActionItem;
  onClick: () => void;
}) {
  const Icon = ICON_MAP[action.icon];

  const content = (
    <>
      <span
        className={cn(
          "text-foreground-muted transition-colors",
          "group-hover:text-primary",
        )}
      >
        <Icon size={18} aria-hidden="true" />
      </span>

      <span>{action.label}</span>
    </>
  );

  const baseClassName = cn(
    "group flex w-full items-center gap-3",
    "px-4 py-3.5",
    TEXT.strong,
    "text-left",
    "text-foreground",
    "transition-colors",
    "hover:bg-surface-hover hover:text-primary",
    FOCUS_RING.line,
  );

  if (action.href) {
    return (
      <Link href={action.href} className={baseClassName} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={baseClassName} onClick={onClick}>
      {content}
    </button>
  );
}
